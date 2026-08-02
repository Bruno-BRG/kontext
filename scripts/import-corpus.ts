import "dotenv/config";
import { createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";
import {
  PrismaClient,
  type CefrLevel,
  type ExerciseMode,
  type Gender,
  type PartOfSpeech,
} from "../src/generated/prisma/client";
import type { NormalizedExercise, NormalizedWord } from "./lib/corpus-types";
import { ALL_CATEGORIES } from "./lib/normalize";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "prisma", "data", "normalized");
const BATCH = Number(process.env.CONTENT_IMPORT_BATCH ?? 50);

async function readJsonl<T>(filePath: string): Promise<T[]> {
  const rows: T[] = [];
  if (!existsSync(filePath)) {
    throw new Error(`Missing ${filePath}. Run npm run content:normalize first.`);
  }
  const rl = createInterface({
    input: createReadStream(filePath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    rows.push(JSON.parse(trimmed) as T);
  }
  return rows;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function upsertCategories(): Promise<Record<string, string>> {
  const map: Record<string, string> = {};
  for (const cat of ALL_CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { nameEn: cat.nameEn, namePt: cat.namePt, sortOrder: cat.sortOrder },
      create: {
        slug: cat.slug,
        nameEn: cat.nameEn,
        namePt: cat.namePt,
        sortOrder: cat.sortOrder,
      },
    });
    map[cat.slug] = row.id;
  }
  return map;
}

async function importWords(words: NormalizedWord[], categoryMap: Record<string, string>) {
  const idByKey = new Map<string, string>();
  let upserted = 0;

  for (const batch of chunk(words, BATCH)) {
    for (const word of batch) {
      const key = `${word.article}|${word.lemma}`;
      const row = await prisma.word.upsert({
        where: { lemma_article: { lemma: word.lemma, article: word.article } },
        update: {
          displayForm: word.displayForm,
          translationEn: word.translationEn,
          translationPt: word.translationPt,
          partOfSpeech: word.partOfSpeech as PartOfSpeech,
          gender: word.gender as Gender,
          cefrLevel: word.cefrLevel as CefrLevel,
          difficulty: word.difficulty,
          status: "APPROVED",
          categoryId: categoryMap[word.categorySlug] ?? categoryMap.general,
        },
        create: {
          lemma: word.lemma,
          article: word.article,
          displayForm: word.displayForm,
          translationEn: word.translationEn,
          translationPt: word.translationPt,
          partOfSpeech: word.partOfSpeech as PartOfSpeech,
          gender: word.gender as Gender,
          cefrLevel: word.cefrLevel as CefrLevel,
          difficulty: word.difficulty,
          status: "APPROVED",
          categoryId: categoryMap[word.categorySlug] ?? categoryMap.general,
        },
      });
      idByKey.set(key, row.id);

      if (word.examples.length > 0) {
        const existing = await prisma.wordExample.count({ where: { wordId: row.id } });
        if (existing === 0) {
          await prisma.wordExample.createMany({
            data: word.examples.map((ex) => ({
              wordId: row.id,
              sentenceDe: ex.de,
              sentenceEn: ex.en,
              sentencePt: ex.pt ?? ex.en,
            })),
          });
        }
      }
    }
    upserted += batch.length;
    if (upserted % 250 === 0 || upserted === words.length) {
      console.log(`Words: ${upserted}/${words.length}`);
    }
  }

  return idByKey;
}

async function importExercises(
  exercises: NormalizedExercise[],
  categoryMap: Record<string, string>,
  idByKey: Map<string, string>,
) {
  const force = process.env.CONTENT_IMPORT_FORCE === "1";
  const existing = await prisma.exercise.findMany({
    select: { promptText: true, mode: true },
  });
  const seen = new Set(existing.map((e) => `${e.mode}::${e.promptText}`));

  if (!force && existing.length > 1000) {
    console.log(
      `Exercises already present (${existing.length}). Set CONTENT_IMPORT_FORCE=1 to add missing ones.`,
    );
  }

  let created = 0;
  let skipped = 0;
  const pendingLinks: { exerciseId: string; wordId: string }[] = [];

  for (const batch of chunk(exercises, BATCH)) {
    const toCreate = batch.filter((ex) => {
      const key = `${ex.mode}::${ex.promptText}`;
      if (seen.has(key)) {
        skipped++;
        return false;
      }
      seen.add(key);
      return true;
    });

    if (toCreate.length === 0) continue;

    const createdRows = await prisma.$transaction(
      toCreate.map((ex) =>
        prisma.exercise.create({
          data: {
            mode: ex.mode as ExerciseMode,
            promptHtml: ex.promptHtml,
            promptText: ex.promptText,
            fullTranslationEn: ex.fullTranslationEn,
            fullTranslationPt: ex.fullTranslationPt,
            explanationEn: ex.explanationEn,
            explanationPt: ex.explanationPt,
            options: ex.options,
            correctIndex: ex.correctIndex,
            germanSegments: ex.germanSegments,
            cefrLevel: ex.cefrLevel as CefrLevel,
            difficulty: ex.difficulty,
            status: "APPROVED",
            createdByAi: false,
            categoryId: categoryMap[ex.categorySlug] ?? categoryMap.general,
          },
        }),
      ),
    );

    for (let i = 0; i < toCreate.length; i++) {
      const ex = toCreate[i]!;
      const row = createdRows[i]!;
      for (const k of ex.wordKeys) {
        const wordId = idByKey.get(k);
        if (wordId) pendingLinks.push({ exerciseId: row.id, wordId });
      }
    }

    created += toCreate.length;
    const done = created + skipped;
    if (done % 500 < BATCH || done >= exercises.length) {
      console.log(`Exercises: created=${created} skipped=${skipped} / ${exercises.length}`);
    }
  }

  for (const batch of chunk(pendingLinks, 500)) {
    await prisma.exerciseWord.createMany({ data: batch, skipDuplicates: true });
  }

  return created;
}

async function main() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is required");
  }

  console.log("Loading normalized corpus...");
  const words = await readJsonl<NormalizedWord>(path.join(OUT_DIR, "words.jsonl"));
  const exercises = await readJsonl<NormalizedExercise>(path.join(OUT_DIR, "exercises.jsonl"));
  console.log(`Loaded ${words.length} words, ${exercises.length} exercises`);

  const categoryMap = await upsertCategories();
  const idByKey = await importWords(words, categoryMap);
  const createdExercises = await importExercises(exercises, categoryMap, idByKey);

  const [wordCount, exerciseCount, byLevel] = await Promise.all([
    prisma.word.count(),
    prisma.exercise.count(),
    prisma.word.groupBy({ by: ["cefrLevel"], _count: true }),
  ]);

  console.log(
    JSON.stringify(
      {
        importComplete: true,
        createdExercises,
        dbWords: wordCount,
        dbExercises: exerciseCount,
        wordsByLevel: Object.fromEntries(byLevel.map((r) => [r.cefrLevel, r._count])),
      },
      null,
      2,
    ),
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
