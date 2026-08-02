import { prisma } from "@/lib/db";
import { applySm2, qualityFromCorrect } from "@/domain/srs/sm2";
import { startOfUtcDay } from "@/lib/utils";
import {
  getProgressionProfile,
} from "@/domain/study/progression-service";
import {
  scoreExerciseForProfile,
  shouldPromoteCefr,
} from "@/domain/study/progression";
import {
  generateAndPersistAiExercises,
  pickWordsForAiSession,
} from "@/domain/study/ai-exercise-service";
import { semanticValidateContextExercise } from "@/domain/ai/semantic-validate";
import type { CefrLevel, ExerciseMode } from "@/generated/prisma/client";
import { Prisma } from "@/generated/prisma/client";

const XP_CORRECT = 12;
const XP_INCORRECT = 3;

export async function startStudySession(params: {
  userId: string;
  mode: ExerciseMode;
  count: number;
  categorySlug?: string;
  cefrLevel: CefrLevel;
}) {
  const profile = await getProgressionProfile(params.userId);
  const levels = levelsUpTo(profile.cefrCeiling);

  const selected: Array<{ id: string }> = [];
  let aiCount = 0;

  // Prefer live AI CONTEXT exercises (natural sentences, always fresh).
  if (params.mode === "CONTEXT") {
    const words = await pickWordsForAiSession({
      levels,
      count: params.count,
      categorySlug: params.categorySlug,
    });
    const aiExercises = await generateAndPersistAiExercises({
      userId: params.userId,
      words,
      mode: params.mode,
    });
    for (const exercise of aiExercises) {
      if (selected.length >= params.count) break;
      selected.push({ id: exercise.id });
      aiCount += 1;
    }
  }

  // Fill remaining slots from the bank: prefer AI-approved, then DE_TO_EN, avoid known-bad template smell when possible.
  if (selected.length < params.count) {
    const needed = params.count - selected.length;
    const bank = await loadBankExercises({
      mode: params.mode,
      levels,
      minDiff: Math.max(1, profile.minDifficulty - 1),
      maxDiff: profile.maxDifficulty + 1,
      categorySlug: params.categorySlug,
      excludeIds: selected.map((s) => s.id),
      take: Math.max(needed * 8, 40),
    });

    const ranked = bank
      .filter((exercise) => {
        if (exercise.createdByAi) return true;
        if (params.mode !== "CONTEXT") return true;
        const word = exercise.words[0]?.word;
        if (!word) return false;
        const semantic = semanticValidateContextExercise(
          {
            promptHtml: exercise.promptHtml,
            promptText: exercise.promptText,
            fullTranslationEn: exercise.fullTranslationEn,
            fullTranslationPt: exercise.fullTranslationPt ?? undefined,
            explanationEn: exercise.explanationEn,
            explanationPt: exercise.explanationPt ?? undefined,
            options: exercise.options,
            correctIndex: exercise.correctIndex,
            germanSegments: exercise.germanSegments,
          },
          { lemma: word.lemma, translationEn: word.translationEn },
        );
        return semantic.ok;
      })
      .map((exercise) => ({
        exercise,
        score:
          scoreExerciseForProfile(exercise, profile) +
          Math.random() * 3 +
          (exercise.createdByAi ? 8 : 0) +
          (exercise.mode === "DE_TO_EN" ? 2 : 0),
      }))
      .sort((a, b) => b.score - a.score);

    for (const row of ranked) {
      if (selected.length >= params.count) break;
      selected.push({ id: row.exercise.id });
    }
  }

  if (selected.length === 0) {
    throw new Error("No exercises available for this level/category");
  }

  const session = await prisma.studySession.create({
    data: {
      userId: params.userId,
      mode: params.mode,
      total: selected.length,
      items: {
        create: selected.map((exercise, index) => ({
          exerciseId: exercise.id,
          position: index,
        })),
      },
    },
    include: {
      items: {
        orderBy: { position: "asc" },
        include: {
          exercise: {
            include: {
              words: { include: { word: { include: { examples: true } } } },
              category: true,
            },
          },
        },
      },
    },
  });

  return { session, profile, aiCount };
}

async function loadBankExercises(params: {
  mode: ExerciseMode;
  levels: CefrLevel[];
  minDiff: number;
  maxDiff: number;
  categorySlug?: string;
  excludeIds: string[];
  take: number;
}) {
  const levelFilter = Prisma.join(params.levels);
  const exclude = params.excludeIds.length
    ? Prisma.sql`AND e.id NOT IN (${Prisma.join(params.excludeIds)})`
    : Prisma.empty;

  const candidateIds = params.categorySlug
    ? await prisma.$queryRaw<{ id: string }[]>`
        SELECT e.id FROM "Exercise" e
        INNER JOIN "Category" c ON c.id = e."categoryId"
        WHERE e.mode::text = ${params.mode}
          AND e.status::text = 'APPROVED'
          AND e."cefrLevel"::text IN (${levelFilter})
          AND e.difficulty BETWEEN ${params.minDiff} AND ${params.maxDiff}
          AND c.slug = ${params.categorySlug}
          ${exclude}
        ORDER BY RANDOM()
        LIMIT ${params.take}
      `
    : await prisma.$queryRaw<{ id: string }[]>`
        SELECT e.id FROM "Exercise" e
        WHERE e.mode::text = ${params.mode}
          AND e.status::text = 'APPROVED'
          AND e."cefrLevel"::text IN (${levelFilter})
          AND e.difficulty BETWEEN ${params.minDiff} AND ${params.maxDiff}
          ${exclude}
        ORDER BY RANDOM()
        LIMIT ${params.take}
      `;

  if (candidateIds.length === 0) return [];

  return prisma.exercise.findMany({
    where: { id: { in: candidateIds.map((row) => row.id) } },
    include: {
      words: { include: { word: true } },
      category: true,
    },
  });
}

export async function submitAnswer(params: {
  userId: string;
  sessionId: string;
  exerciseId: string;
  selectedIndex: number;
  responseMs?: number;
}) {
  const session = await prisma.studySession.findFirst({
    where: { id: params.sessionId, userId: params.userId, endedAt: null },
  });
  if (!session) throw new Error("Session not found");

  const exercise = await prisma.exercise.findUnique({
    where: { id: params.exerciseId },
    include: {
      words: { include: { word: { include: { examples: true } } } },
    },
  });
  if (!exercise) throw new Error("Exercise not found");

  const isCorrect = params.selectedIndex === exercise.correctIndex;
  const xp = isCorrect ? XP_CORRECT : XP_INCORRECT;

  const primaryWord = exercise.words[0]?.word;

  const answer = await prisma.answerRecord.create({
    data: {
      userId: params.userId,
      sessionId: session.id,
      exerciseId: exercise.id,
      wordId: primaryWord?.id,
      mode: exercise.mode,
      selectedIndex: params.selectedIndex,
      isCorrect,
      responseMs: params.responseMs,
    },
  });

  await prisma.studySession.update({
    where: { id: session.id },
    data: {
      score: { increment: isCorrect ? 1 : 0 },
      xpEarned: { increment: xp },
    },
  });

  await prisma.user.update({
    where: { id: params.userId },
    data: { xp: { increment: xp } },
  });

  if (primaryWord) {
    await updateSrsCard({
      userId: params.userId,
      wordId: primaryWord.id,
      isCorrect,
      responseMs: params.responseMs,
    });
  }

  await touchActivity({
    userId: params.userId,
    correct: isCorrect,
    xp,
  });

  return {
    answer,
    isCorrect,
    correctIndex: exercise.correctIndex,
    explanationEn: exercise.explanationEn,
    explanationPt: exercise.explanationPt,
    fullTranslationEn: exercise.fullTranslationEn,
    fullTranslationPt: exercise.fullTranslationPt,
    word: primaryWord
      ? {
          id: primaryWord.id,
          displayForm: primaryWord.displayForm,
          article: primaryWord.article,
          lemma: primaryWord.lemma,
          gender: primaryWord.gender,
          plural: primaryWord.plural,
          translationEn: primaryWord.translationEn,
          translationPt: primaryWord.translationPt,
          ipa: primaryWord.ipa,
          examples: primaryWord.examples,
        }
      : null,
    xpEarned: xp,
  };
}

export async function completeSession(params: {
  userId: string;
  sessionId: string;
  durationSec: number;
}) {
  const session = await prisma.studySession.findFirst({
    where: { id: params.sessionId, userId: params.userId },
  });
  if (!session) throw new Error("Session not found");

  const updated = await prisma.studySession.update({
    where: { id: session.id },
    data: {
      endedAt: new Date(),
      durationSec: params.durationSec,
    },
  });

  await updateStreak(params.userId);
  await prisma.user.update({
    where: { id: params.userId },
    data: {
      studyMinutesTotal: { increment: Math.ceil(params.durationSec / 60) },
    },
  });

  const user = await prisma.user.findUniqueOrThrow({ where: { id: params.userId } });
  const profile = await getProgressionProfile(params.userId);
  const promoted = shouldPromoteCefr(profile, user.cefrLevel);
  if (promoted) {
    await prisma.user.update({
      where: { id: params.userId },
      data: { cefrLevel: promoted },
    });
  }

  return { session: updated, profile, promotedCefr: promoted };
}

async function updateSrsCard(params: {
  userId: string;
  wordId: string;
  isCorrect: boolean;
  responseMs?: number;
}) {
  const existing = await prisma.srsCard.findUnique({
    where: {
      userId_wordId: { userId: params.userId, wordId: params.wordId },
    },
  });

  const quality = qualityFromCorrect(params.isCorrect, params.responseMs);
  const next = applySm2(
    existing ?? { easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0 },
    quality,
  );

  await prisma.srsCard.upsert({
    where: {
      userId_wordId: { userId: params.userId, wordId: params.wordId },
    },
    create: {
      userId: params.userId,
      wordId: params.wordId,
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      repetitions: next.repetitions,
      lapses: next.lapses,
      nextReviewAt: next.nextReviewAt,
      lastReviewedAt: new Date(),
      status: next.status,
    },
    update: {
      easeFactor: next.easeFactor,
      intervalDays: next.intervalDays,
      repetitions: next.repetitions,
      lapses: next.lapses,
      nextReviewAt: next.nextReviewAt,
      lastReviewedAt: new Date(),
      status: next.status,
    },
  });
}

async function touchActivity(params: {
  userId: string;
  correct: boolean;
  xp: number;
}) {
  const date = startOfUtcDay();
  await prisma.activityDay.upsert({
    where: { userId_date: { userId: params.userId, date } },
    create: {
      userId: params.userId,
      date,
      exercisesDone: 1,
      correctCount: params.correct ? 1 : 0,
      xpEarned: params.xp,
      minutesStudied: 1,
    },
    update: {
      exercisesDone: { increment: 1 },
      correctCount: { increment: params.correct ? 1 : 0 },
      xpEarned: { increment: params.xp },
    },
  });
}

async function updateStreak(userId: string) {
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
  const today = startOfUtcDay();
  const last = user.lastStudyDate ? startOfUtcDay(user.lastStudyDate) : null;

  let streakDays = user.streakDays;
  if (!last) {
    streakDays = 1;
  } else {
    const diffDays = Math.round((today.getTime() - last.getTime()) / 86_400_000);
    if (diffDays === 0) {
      // same day
    } else if (diffDays === 1) {
      streakDays += 1;
    } else {
      streakDays = 1;
    }
  }

  await prisma.user.update({
    where: { id: userId },
    data: {
      streakDays,
      longestStreak: Math.max(user.longestStreak, streakDays),
      lastStudyDate: new Date(),
    },
  });
}

function levelsUpTo(level: CefrLevel): CefrLevel[] {
  const order: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  const idx = order.indexOf(level);
  return order.slice(0, Math.max(0, idx) + 1);
}
