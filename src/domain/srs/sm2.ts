/**
 * SM-2 spaced repetition algorithm.
 * Quality: 0–5 (0–2 fail, 3–5 pass).
 */
export type SrsState = {
  easeFactor: number;
  intervalDays: number;
  repetitions: number;
  lapses: number;
};

export type SrsResult = SrsState & {
  nextReviewAt: Date;
  status: "LEARNING" | "REVIEW" | "MASTERED";
};

export function qualityFromCorrect(isCorrect: boolean, responseMs?: number): number {
  if (!isCorrect) return 1;
  if (responseMs == null) return 4;
  if (responseMs < 3000) return 5;
  if (responseMs < 8000) return 4;
  return 3;
}

export function applySm2(state: SrsState, quality: number, now = new Date()): SrsResult {
  const q = Math.max(0, Math.min(5, Math.round(quality)));
  let { easeFactor, intervalDays, repetitions, lapses } = state;

  if (q < 3) {
    repetitions = 0;
    intervalDays = 1;
    lapses += 1;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
  } else {
    if (repetitions === 0) intervalDays = 1;
    else if (repetitions === 1) intervalDays = 6;
    else intervalDays = Math.round(intervalDays * easeFactor);

    repetitions += 1;
    easeFactor = Math.max(
      1.3,
      easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
    );
  }

  const nextReviewAt = new Date(now);
  nextReviewAt.setUTCDate(nextReviewAt.getUTCDate() + Math.max(1, intervalDays));

  let status: SrsResult["status"] = "LEARNING";
  if (repetitions >= 5 && intervalDays >= 21) status = "MASTERED";
  else if (repetitions >= 2) status = "REVIEW";

  return { easeFactor, intervalDays, repetitions, lapses, nextReviewAt, status };
}
