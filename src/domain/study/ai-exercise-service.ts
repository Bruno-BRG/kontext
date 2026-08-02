import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import {
  generateContextExercisesWithAi,
  type WordForContextGen,
} from "@/domain/ai/generate-context";
import type { CefrLevel, ExerciseMode, Prisma } from "@/generated/prisma/client";

type WordWithBits = Prisma.WordGetPayload<{
  include: {
    category: { select: { slug: true } };
    examples: true;
  };
}>;

const aiHits = new Map<string, { count: number; resetAt: number }>();

function allowAiCall(userId: string): boolean {
  const limit = getEnv().RATE_LIMIT_AI_PER_MINUTE;
  const now = Date.now();
  const row = aiHits.get(userId);
  if (!row || now > row.resetAt) {
    aiHits.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (row.count >= limit) return false;
  row.count += 1;
  return true;
}

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

function toGenInput(word: WordWithBits): WordForContextGen {
  return {
    id: word.id,
    lemma: word.lemma,
    article: word.article ?? "",
    displayForm: word.displayForm,
    translationEn: word.translationEn,
    translationPt: word.translationPt,
    partOfSpeech: String(word.partOfSpeech),
    gender: String(word.gender),
    cefrLevel: String(word.cefrLevel),
    categorySlug: word.category?.slug ?? null,
    exampleDe: word.examples[0]?.sentenceDe ?? null,
    exampleEn: word.examples[0]?.sentenceEn ?? null,
  };
}

export async function pickWordsForAiSession(params: {
  levels: CefrLevel[];
  count: number;
  categorySlug?: string;
}): Promise<WordWithBits[]> {
  const words = await prisma.word.findMany({
    where: {
      status: "APPROVED",
      cefrLevel: { in: params.levels },
      ...(params.categorySlug ? { category: { slug: params.categorySlug } } : {}),
    },
    include: {
      category: { select: { slug: true } },
      examples: { take: 1 },
    },
    take: 500,
  });

  return shuffle(words).slice(0, Math.max(params.count, Math.min(params.count + 2, words.length)));
}

export async function generateAndPersistAiExercises(params: {
  userId: string;
  words: WordWithBits[];
  mode: ExerciseMode;
}) {
  if (params.mode !== "CONTEXT") return [];
  if (!allowAiCall(params.userId)) {
    logger.info({ userId: params.userId }, "AI rate limit hit for session generation");
    return [];
  }

  try {
    const generated = await generateContextExercisesWithAi(params.words.map(toGenInput));
    if (generated.length === 0) return [];

    const persisted = [];

    for (const item of generated) {
      const word = params.words.find((w) => w.id === item.wordId);
      if (!word) continue;

      const exercise = await prisma.exercise.create({
        data: {
          mode: "CONTEXT",
          promptHtml: item.exercise.promptHtml,
          promptText: item.exercise.promptText,
          fullTranslationEn: item.exercise.fullTranslationEn,
          fullTranslationPt: item.exercise.fullTranslationPt,
          explanationEn: item.exercise.explanationEn,
          explanationPt: item.exercise.explanationPt,
          options: item.exercise.options,
          correctIndex: item.exercise.correctIndex,
          germanSegments: item.exercise.germanSegments,
          cefrLevel: word.cefrLevel,
          difficulty: word.difficulty,
          status: "APPROVED",
          createdByAi: true,
          categoryId: word.categoryId,
          words: { create: [{ wordId: word.id }] },
        },
        include: {
          words: {
            include: {
              word: { include: { examples: true } },
            },
          },
          category: true,
        },
      });

      await prisma.aiGeneratedContent.create({
        data: {
          type: "CONTEXT_SENTENCE",
          status: "APPROVED",
          model: item.model,
          payload: {
            wordId: word.id,
            lemma: word.lemma,
            exerciseId: exercise.id,
            provider: item.provider,
          },
          authorId: params.userId,
        },
      });

      persisted.push(exercise);
    }

    logger.info(
      { userId: params.userId, requested: params.words.length, saved: persisted.length },
      "AI context exercises persisted",
    );
    return persisted;
  } catch (error) {
    logger.error({ err: error }, "AI context generation failed");
    return [];
  }
}
