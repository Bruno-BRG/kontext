import { createReadStream, createWriteStream, mkdirSync, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import path from "node:path";
import type { Cefr, NormalizedExercise, NormalizedWord, RawCorpusEntry } from "./lib/corpus-types";
import { wordKey } from "./lib/corpus-types";
import {
  ALL_CATEGORIES,
  cleanGloss,
  difficultyFor,
  inferCategory,
  isUsableExample,
  mapGender,
  mapPos,
  shouldKeepEntry,
} from "./lib/normalize";
import {
  generateArticleExercise,
  generateContextExercise,
  generateDeToEnExercise,
  generateMultiWordExercise,
} from "./lib/exercise-templates";

const ROOT = path.resolve(__dirname, "..");
const RAW_DIR = path.join(ROOT, "prisma", "data", "raw");
const OUT_DIR = path.join(ROOT, "prisma", "data", "normalized");

const LEVELS: Cefr[] = ["A1", "A2", "B1", "B2", "C1"];

async function readJsonl(filePath: string): Promise<RawCorpusEntry[]> {
  const rows: RawCorpusEntry[] = [];
  if (!existsSync(filePath)) return rows;
  const rl = createInterface({ input: createReadStream(filePath, { encoding: "utf8" }), crlfDelay: Infinity });
  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      rows.push(JSON.parse(trimmed) as RawCorpusEntry);
    } catch {
      // skip bad line
    }
  }
  return rows;
}

function toNormalized(entry: RawCorpusEntry, cefr: Cefr): NormalizedWord | null {
  if (!shouldKeepEntry(entry)) return null;
  const lemma = entry.german.trim();
  const pos = mapPos(entry.pos);
  const { gender, article } = mapGender(entry.gender);
  // Non-nouns rarely use articles from source gender field
  const finalArticle = pos === "NOUN" ? article : "";
  const finalGender = pos === "NOUN" ? gender : "NONE";
  const translationEn = cleanGloss(entry.english || entry.all_translations || "");
  if (!translationEn) return null;

  const examples =
    isUsableExample(entry.example_de, entry.example_en)
      ? [{ de: entry.example_de!.trim(), en: entry.example_en!.trim(), pt: entry.example_en!.trim() }]
      : [];

  return {
    lemma,
    article: finalArticle,
    displayForm: finalArticle ? `${finalArticle} ${lemma}` : lemma,
    translationEn,
    translationPt: translationEn, // enriched later; EN gloss keeps PT UI usable
    partOfSpeech: pos,
    gender: finalGender,
    cefrLevel: cefr,
    difficulty: difficultyFor(cefr),
    categorySlug: inferCategory(lemma, translationEn),
    frequencyRank: entry.frequency_rank ?? 99999,
    examples,
  };
}

function writeJsonl(filePath: string, rows: unknown[]) {
  const stream = createWriteStream(filePath, { encoding: "utf8" });
  for (const row of rows) {
    stream.write(`${JSON.stringify(row)}\n`);
  }
  stream.end();
}

function distractorsFor(word: NormalizedWord, pool: NormalizedWord[]): string[] {
  const samePos = pool.filter(
    (w) =>
      w.partOfSpeech === word.partOfSpeech &&
      w.lemma !== word.lemma &&
      w.translationEn.toLowerCase() !== word.translationEn.toLowerCase(),
  );
  const sameLevel = samePos.filter((w) => w.cefrLevel === word.cefrLevel);
  const source = sameLevel.length >= 8 ? sameLevel : samePos;
  // Stable pick by frequency proximity
  const sorted = [...source].sort(
    (a, b) => Math.abs(a.frequencyRank - word.frequencyRank) - Math.abs(b.frequencyRank - word.frequencyRank),
  );
  return sorted.slice(0, 12).map((w) => w.translationEn);
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  const words: NormalizedWord[] = [];
  const seen = new Set<string>();

  for (const level of LEVELS) {
    const file = path.join(RAW_DIR, `${level.toLowerCase()}.jsonl`);
    const raw = await readJsonl(file);
    let kept = 0;
    for (const entry of raw) {
      const word = toNormalized(entry, level);
      if (!word) continue;
      const key = wordKey(word.article, word.lemma);
      if (seen.has(key)) continue;
      // Also skip duplicate lemma with empty article if noun with article already exists
      if (word.article && seen.has(wordKey("", word.lemma))) {
        // prefer articulated noun form — drop bare if present later via key order
      }
      seen.add(key);
      words.push(word);
      kept++;
    }
    console.log(`${level}: kept ${kept} / raw ${raw.length}`);
  }

  // Prefer noun+article over bare lemma duplicates
  const byLemma = new Map<string, NormalizedWord[]>();
  for (const w of words) {
    const list = byLemma.get(w.lemma.toLowerCase()) ?? [];
    list.push(w);
    byLemma.set(w.lemma.toLowerCase(), list);
  }
  const deduped: NormalizedWord[] = [];
  for (const group of byLemma.values()) {
    if (group.length === 1) {
      deduped.push(group[0]!);
      continue;
    }
    const withArticle = group.find((g) => g.article);
    const preferred =
      withArticle ??
      group.sort((a, b) => a.frequencyRank - b.frequencyRank)[0]!;
    deduped.push(preferred);
  }
  deduped.sort((a, b) => a.frequencyRank - b.frequencyRank || a.lemma.localeCompare(b.lemma));

  const exercises: NormalizedExercise[] = [];
  let ctxOk = 0;
  let deOk = 0;
  let artOk = 0;
  let multiOk = 0;
  let failed = 0;

  for (const word of deduped) {
    const distractors = distractorsFor(word, deduped);
    const ctx = generateContextExercise(word, distractors);
    if (ctx) {
      exercises.push(ctx);
      ctxOk++;
    } else failed++;

    const de = generateDeToEnExercise(word, distractors);
    if (de) {
      exercises.push(de);
      deOk++;
    }

    const art = generateArticleExercise(word);
    if (art) {
      exercises.push(art);
      artOk++;
    }
  }

  // Multi-token denser drills for B1+ (same category pairs)
  const advanced = deduped.filter((w) => ["B1", "B2", "C1"].includes(w.cefrLevel));
  const byCategory = new Map<string, NormalizedWord[]>();
  for (const w of advanced) {
    const list = byCategory.get(w.categorySlug) ?? [];
    list.push(w);
    byCategory.set(w.categorySlug, list);
  }

  for (const [, list] of byCategory) {
    const limit = Math.min(list.length - 1, Math.floor(list.length * 0.35));
    for (let i = 0; i < limit; i++) {
      const a = list[i]!;
      const b = list[(i + 3) % list.length]!;
      if (a.lemma === b.lemma) continue;
      const multi = generateMultiWordExercise(a, b);
      if (multi) {
        exercises.push(multi);
        multiOk++;
      }
    }
  }

  writeJsonl(path.join(OUT_DIR, "words.jsonl"), deduped);
  writeJsonl(path.join(OUT_DIR, "exercises.jsonl"), exercises);
  writeJsonl(path.join(OUT_DIR, "categories.jsonl"), [...ALL_CATEGORIES]);

  const byLevel: Record<string, number> = {};
  for (const w of deduped) byLevel[w.cefrLevel] = (byLevel[w.cefrLevel] ?? 0) + 1;

  const summary = {
    generatedAt: new Date().toISOString(),
    words: deduped.length,
    exercises: exercises.length,
    byLevel,
    exerciseBreakdown: { context: ctxOk, deToEn: deOk, article: artOk, multi: multiOk, failed },
    categories: ALL_CATEGORIES.length,
  };
  writeJsonl(path.join(OUT_DIR, "summary.jsonl"), [summary]);
  console.log(JSON.stringify(summary, null, 2));
  console.log(`Wrote ${OUT_DIR}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
