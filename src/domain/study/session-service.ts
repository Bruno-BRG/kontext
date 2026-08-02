import { prisma } from "@/lib/db";
import { applySm2, qualityFromCorrect } from "@/domain/srs/sm2";
import { startOfUtcDay } from "@/lib/utils";
import type { CefrLevel, ExerciseMode } from "@/generated/prisma/client";

const XP_CORRECT = 12;
const XP_INCORRECT = 3;

export async function startStudySession(params: {
  userId: string;
  mode: ExerciseMode;
  count: number;
  categorySlug?: string;
  cefrLevel: CefrLevel;
}) {
  const where = {
    mode: params.mode,
    status: "APPROVED" as const,
    cefrLevel: { in: levelsUpTo(params.cefrLevel) },
    ...(params.categorySlug
      ? { category: { slug: params.categorySlug } }
      : {}),
  };

  const pool = await prisma.exercise.findMany({
    where,
    include: {
      words: { include: { word: true } },
      category: true,
    },
    take: 100,
  });

  if (pool.length === 0) {
    throw new Error("No exercises available for this level/category");
  }

  const selected = shuffle(pool).slice(0, Math.min(params.count, pool.length));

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

  return session;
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

  return updated;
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

function shuffle<T>(items: T[]) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
