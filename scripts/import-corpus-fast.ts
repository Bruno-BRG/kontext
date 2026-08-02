/**
 * High-throughput multi-row corpus import.
 * DATABASE_URL=... NODE_TLS_REJECT_UNAUTHORIZED=0 npx tsx scripts/import-corpus-fast.ts
 */
import "dotenv/config";
import { createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import { randomBytes } from "node:crypto";
import pg from "pg";
import type { NormalizedExercise, NormalizedWord } from "./lib/corpus-types";
import { ALL_CATEGORIES } from "./lib/normalize";

const { Pool } = pg;
const ROOT = path.resolve(__dirname, "..");
const OUT_DIR = path.join(ROOT, "prisma", "data", "normalized");
const WORD_BATCH = 150;
const EX_BATCH = 80;
const LINK_BATCH = 500;
const SKIP_EXAMPLES = process.env.CONTENT_SKIP_EXAMPLES !== "0";

function cuidLike(): string {
  return `c${randomBytes(12).toString("hex")}`;
}

async function readJsonl<T>(filePath: string): Promise<T[]> {
  const rows: T[] = [];
  if (!existsSync(filePath)) throw new Error(`Missing ${filePath}`);
  const rl = createInterface({
    input: createReadStream(filePath, { encoding: "utf8" }),
    crlfDelay: Infinity,
  });
  for await (const line of rl) {
    const t = line.trim();
    if (t) rows.push(JSON.parse(t) as T);
  }
  return rows;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL required");

  const pool = new Pool({
    connectionString,
    ssl: { rejectUnauthorized: false },
    max: 3,
    statement_timeout: 180_000,
  });

  console.log("Loading normalized files...");
  const words = await readJsonl<NormalizedWord>(path.join(OUT_DIR, "words.jsonl"));
  const exercises = await readJsonl<NormalizedExercise>(path.join(OUT_DIR, "exercises.jsonl"));
  console.log(`Loaded ${words.length} words, ${exercises.length} exercises (skipExamples=${SKIP_EXAMPLES})`);

  const client = await pool.connect();
  try {
    await client.query("SET synchronous_commit = off");

    const categoryMap = new Map<string, string>();
    for (const cat of ALL_CATEGORIES) {
      const res = await client.query<{ id: string }>(
        `INSERT INTO "Category" (id, slug, "nameEn", "namePt", "sortOrder", "createdAt", "updatedAt")
         VALUES ($1,$2,$3,$4,$5,NOW(),NOW())
         ON CONFLICT (slug) DO UPDATE SET
           "nameEn"=EXCLUDED."nameEn",
           "namePt"=EXCLUDED."namePt",
           "sortOrder"=EXCLUDED."sortOrder",
           "updatedAt"=NOW()
         RETURNING id`,
        [cuidLike(), cat.slug, cat.nameEn, cat.namePt, cat.sortOrder],
      );
      categoryMap.set(cat.slug, res.rows[0]!.id);
    }
    console.log(`Categories: ${categoryMap.size}`);

    let wDone = 0;
    for (const batch of chunk(words, WORD_BATCH)) {
      const values: unknown[] = [];
      const placeholders: string[] = [];
      batch.forEach((word, i) => {
        const o = i * 11;
        placeholders.push(
          `($${o + 1},$${o + 2},$${o + 3},$${o + 4},$${o + 5},$${o + 6},$${o + 7}::"PartOfSpeech",$${o + 8}::"Gender",$${o + 9}::"CefrLevel",$${o + 10},'APPROVED'::"ContentStatus",false,$${o + 11},'{}','{}',NOW(),NOW())`,
        );
        values.push(
          cuidLike(),
          word.lemma,
          word.article,
          word.displayForm,
          word.translationEn,
          word.translationPt,
          word.partOfSpeech,
          word.gender,
          word.cefrLevel,
          word.difficulty,
          categoryMap.get(word.categorySlug) ?? categoryMap.get("general")!,
        );
      });

      await client.query(
        `INSERT INTO "Word" (
           id, lemma, article, "displayForm", "translationEn", "translationPt",
           "partOfSpeech", gender, "cefrLevel", difficulty, status, "createdByAi",
           "categoryId", synonyms, antonyms, "createdAt", "updatedAt"
         ) VALUES ${placeholders.join(",")}
         ON CONFLICT (lemma, article) DO UPDATE SET
           "displayForm"=EXCLUDED."displayForm",
           "translationEn"=EXCLUDED."translationEn",
           "translationPt"=EXCLUDED."translationPt",
           "partOfSpeech"=EXCLUDED."partOfSpeech",
           gender=EXCLUDED.gender,
           "cefrLevel"=EXCLUDED."cefrLevel",
           difficulty=EXCLUDED.difficulty,
           status='APPROVED'::"ContentStatus",
           "categoryId"=EXCLUDED."categoryId",
           "updatedAt"=NOW()`,
        values,
      );

      wDone += batch.length;
      if (wDone % 600 === 0 || wDone === words.length) {
        console.log(`Words upserted: ${wDone}/${words.length}`);
      }
    }

    // Resolve ids in one query
    console.log("Resolving word ids...");
    const idByKey = new Map<string, string>();
    const idRes = await client.query<{ id: string; lemma: string; article: string }>(
      `SELECT id, lemma, article FROM "Word"`,
    );
    for (const row of idRes.rows) {
      idByKey.set(`${row.article}|${row.lemma}`, row.id);
    }
    console.log(`Word id map: ${idByKey.size}`);

    if (!SKIP_EXAMPLES) {
      let exDone = 0;
      const withExamples = words.filter((w) => w.examples.length > 0);
      for (const batch of chunk(withExamples, 100)) {
        for (const word of batch) {
          const wordId = idByKey.get(`${word.article}|${word.lemma}`);
          if (!wordId) continue;
          const countRes = await client.query<{ c: string }>(
            `SELECT COUNT(*)::text AS c FROM "WordExample" WHERE "wordId"=$1`,
            [wordId],
          );
          if (Number(countRes.rows[0]?.c ?? 0) > 0) continue;
          for (const ex of word.examples) {
            await client.query(
              `INSERT INTO "WordExample" (id, "wordId", "sentenceDe", "sentenceEn", "sentencePt")
               VALUES ($1,$2,$3,$4,$5)`,
              [cuidLike(), wordId, ex.de, ex.en, ex.pt ?? ex.en],
            );
          }
        }
        exDone += batch.length;
        console.log(`Examples: ${exDone}/${withExamples.length}`);
      }
    }

    const existingKeys = new Set<string>();
    const existingRes = await client.query<{ mode: string; promptText: string }>(
      `SELECT mode::text AS mode, "promptText" FROM "Exercise"`,
    );
    for (const row of existingRes.rows) existingKeys.add(`${row.mode}::${row.promptText}`);
    console.log(`Existing exercises: ${existingKeys.size}`);

    let created = 0;
    let skipped = 0;
    const links: { exerciseId: string; wordId: string }[] = [];

    for (const batch of chunk(exercises, EX_BATCH)) {
      const toInsert = batch.filter((ex) => {
        const key = `${ex.mode}::${ex.promptText}`;
        if (existingKeys.has(key)) {
          skipped++;
          return false;
        }
        existingKeys.add(key);
        return true;
      });
      if (toInsert.length === 0) continue;

      const values: unknown[] = [];
      const placeholders: string[] = [];
      const batchIds: string[] = [];

      toInsert.forEach((ex, i) => {
        const id = cuidLike();
        batchIds.push(id);
        const o = i * 14;
        placeholders.push(
          `($${o + 1},$${o + 2}::"ExerciseMode",$${o + 3},$${o + 4},$${o + 5},$${o + 6},$${o + 7},$${o + 8},$${o + 9}::text[],$${o + 10},$${o + 11}::text[],$${o + 12}::"CefrLevel",$${o + 13},'APPROVED'::"ContentStatus",false,$${o + 14},NOW(),NOW())`,
        );
        values.push(
          id,
          ex.mode,
          ex.promptHtml,
          ex.promptText,
          ex.fullTranslationEn,
          ex.fullTranslationPt,
          ex.explanationEn,
          ex.explanationPt,
          ex.options,
          ex.correctIndex,
          ex.germanSegments,
          ex.cefrLevel,
          ex.difficulty,
          categoryMap.get(ex.categorySlug) ?? categoryMap.get("general")!,
        );
        for (const wk of ex.wordKeys) {
          const wordId = idByKey.get(wk);
          if (wordId) links.push({ exerciseId: id, wordId });
        }
      });

      await client.query(
        `INSERT INTO "Exercise" (
           id, mode, "promptHtml", "promptText", "fullTranslationEn", "fullTranslationPt",
           "explanationEn", "explanationPt", options, "correctIndex", "germanSegments",
           "cefrLevel", difficulty, status, "createdByAi", "categoryId", "createdAt", "updatedAt"
         ) VALUES ${placeholders.join(",")}`,
        values,
      );

      created += toInsert.length;
      const done = created + skipped;
      if (done % 800 < EX_BATCH || done >= exercises.length) {
        console.log(`Exercises: created=${created} skipped=${skipped} / ${exercises.length}`);
      }
    }

    console.log(`Writing ${links.length} exercise-word links...`);
    for (const batch of chunk(links, LINK_BATCH)) {
      const values: unknown[] = [];
      const placeholders: string[] = [];
      batch.forEach((link, i) => {
        placeholders.push(`($${i * 2 + 1},$${i * 2 + 2})`);
        values.push(link.exerciseId, link.wordId);
      });
      await client.query(
        `INSERT INTO "ExerciseWord" ("exerciseId", "wordId") VALUES ${placeholders.join(",")}
         ON CONFLICT DO NOTHING`,
        values,
      );
    }

    const stats = await client.query<{ words: string; exercises: string }>(
      `SELECT
         (SELECT COUNT(*)::text FROM "Word") AS words,
         (SELECT COUNT(*)::text FROM "Exercise") AS exercises`,
    );
    const byLevel = await client.query<{ cefrLevel: string; c: string }>(
      `SELECT "cefrLevel"::text AS "cefrLevel", COUNT(*)::text AS c FROM "Word" GROUP BY 1 ORDER BY 1`,
    );
    const byMode = await client.query<{ mode: string; c: string }>(
      `SELECT mode::text AS mode, COUNT(*)::text AS c FROM "Exercise" GROUP BY 1 ORDER BY 1`,
    );

    console.log(
      JSON.stringify(
        {
          importComplete: true,
          createdExercises: created,
          skippedExercises: skipped,
          dbWords: Number(stats.rows[0]?.words ?? 0),
          dbExercises: Number(stats.rows[0]?.exercises ?? 0),
          wordsByLevel: Object.fromEntries(byLevel.rows.map((r) => [r.cefrLevel, Number(r.c)])),
          exercisesByMode: Object.fromEntries(byMode.rows.map((r) => [r.mode, Number(r.c)])),
        },
        null,
        2,
      ),
    );
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
