import { prisma } from "@/lib/db";
import {
  computeStage,
  stageConfig,
  type ProgressionProfile,
} from "@/domain/study/progression";

export async function getProgressionProfile(userId: string): Promise<ProgressionProfile> {
  const [user, answerGroups, masteredWords] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.answerRecord.groupBy({
      by: ["isCorrect"],
      where: { userId },
      _count: true,
    }),
    prisma.srsCard.count({
      where: { userId, status: "MASTERED" },
    }),
  ]);

  const correct = answerGroups.find((a) => a.isCorrect)?._count ?? 0;
  const incorrect = answerGroups.find((a) => !a.isCorrect)?._count ?? 0;
  const totalAnswers = correct + incorrect;
  const accuracy = totalAnswers === 0 ? 0 : correct / totalAnswers;

  const stage = computeStage({
    xp: user.xp,
    accuracy,
    totalAnswers,
    masteredWords,
    cefrLevel: user.cefrLevel,
  });

  return {
    stage,
    ...stageConfig(stage),
    accuracy,
    totalAnswers,
    masteredWords,
    xp: user.xp,
  };
}
