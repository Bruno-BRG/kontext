import type { CefrLevel } from "@/generated/prisma/client";

export type ProgressionStage = 1 | 2 | 3 | 4 | 5;

export type ProgressionProfile = {
  stage: ProgressionStage;
  label: string;
  description: string;
  targetGermanCount: number;
  minGermanCount: number;
  maxGermanCount: number;
  minDifficulty: number;
  maxDifficulty: number;
  cefrCeiling: CefrLevel;
  accuracy: number;
  totalAnswers: number;
  masteredWords: number;
  xp: number;
};

export function stageConfig(stage: ProgressionStage): Omit<
  ProgressionProfile,
  "stage" | "accuracy" | "totalAnswers" | "masteredWords" | "xp"
> {
  switch (stage) {
    case 1:
      return {
        label: "First footholds",
        description: "One simple German word per sentence.",
        targetGermanCount: 1,
        minGermanCount: 1,
        maxGermanCount: 1,
        minDifficulty: 1,
        maxDifficulty: 1,
        cefrCeiling: "A1",
      };
    case 2:
      return {
        label: "Building context",
        description: "Mostly one word, with a few two-word sentences.",
        targetGermanCount: 1,
        minGermanCount: 1,
        maxGermanCount: 2,
        minDifficulty: 1,
        maxDifficulty: 2,
        cefrCeiling: "A1",
      };
    case 3:
      return {
        label: "Wider weave",
        description: "Two German words start appearing regularly.",
        targetGermanCount: 2,
        minGermanCount: 1,
        maxGermanCount: 2,
        minDifficulty: 1,
        maxDifficulty: 3,
        cefrCeiling: "A2",
      };
    case 4:
      return {
        label: "Dense context",
        description: "Two to three German words and harder vocabulary.",
        targetGermanCount: 2,
        minGermanCount: 2,
        maxGermanCount: 3,
        minDifficulty: 2,
        maxDifficulty: 4,
        cefrCeiling: "A2",
      };
    case 5:
      return {
        label: "Near immersion",
        description: "Three or more German words and tougher structures.",
        targetGermanCount: 3,
        minGermanCount: 2,
        maxGermanCount: 4,
        minDifficulty: 3,
        maxDifficulty: 5,
        cefrCeiling: "B1",
      };
  }
}

export function computeStage(input: {
  xp: number;
  accuracy: number;
  totalAnswers: number;
  masteredWords: number;
  cefrLevel: CefrLevel;
}): ProgressionStage {
  const { xp, accuracy, totalAnswers, masteredWords, cefrLevel } = input;

  if (totalAnswers < 8) return 1;

  let stage: ProgressionStage = 1;
  if (xp >= 60 && accuracy >= 0.55) stage = 2;
  if (xp >= 160 && accuracy >= 0.65 && masteredWords >= 3) stage = 3;
  if (xp >= 320 && accuracy >= 0.72 && masteredWords >= 6) stage = 4;
  if (xp >= 520 && accuracy >= 0.78 && masteredWords >= 10) stage = 5;

  const cefrRank: Record<CefrLevel, number> = {
    A1: 2,
    A2: 4,
    B1: 5,
    B2: 5,
    C1: 5,
    C2: 5,
  };
  const ceiling = cefrRank[cefrLevel] as ProgressionStage;
  return Math.min(stage, ceiling) as ProgressionStage;
}

export function shouldPromoteCefr(profile: ProgressionProfile, current: CefrLevel): CefrLevel | null {
  if (profile.totalAnswers < 20 || profile.accuracy < 0.75) return null;
  if (current === "A1" && profile.stage >= 3) return "A2";
  if (current === "A2" && profile.stage >= 5) return "B1";
  return null;
}

export function scoreExerciseForProfile(
  exercise: {
    germanSegments: string[];
    difficulty: number;
    cefrLevel: CefrLevel;
  },
  profile: ProgressionProfile,
): number {
  const germanCount = Math.max(1, exercise.germanSegments.length);
  let score = 0;

  const densityDelta = Math.abs(germanCount - profile.targetGermanCount);
  score += Math.max(0, 20 - densityDelta * 8);

  if (germanCount < profile.minGermanCount || germanCount > profile.maxGermanCount) {
    score -= 25;
  }

  if (
    exercise.difficulty >= profile.minDifficulty &&
    exercise.difficulty <= profile.maxDifficulty
  ) {
    score += 15;
  } else {
    score -= Math.abs(exercise.difficulty - profile.targetGermanCount) * 4;
  }

  score += Math.min(exercise.difficulty, profile.maxDifficulty);

  const levels: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
  if (levels.indexOf(exercise.cefrLevel) <= levels.indexOf(profile.cefrCeiling)) {
    score += 5;
  } else {
    score -= 30;
  }

  return score;
}
