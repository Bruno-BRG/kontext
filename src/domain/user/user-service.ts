import { hash } from "bcryptjs";
import { prisma } from "@/lib/db";
import { registerSchema } from "@/lib/validators";

export async function registerUser(input: unknown) {
  const data = registerSchema.parse(input);
  const email = data.email.toLowerCase();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new Error("Email already registered");
  }

  const passwordHash = await hash(data.password, 12);
  const bootstrapAdmin = process.env.ADMIN_BOOTSTRAP_EMAIL?.toLowerCase();

  return prisma.user.create({
    data: {
      email,
      name: data.name,
      passwordHash,
      role: bootstrapAdmin && bootstrapAdmin === email ? "ADMIN" : "USER",
    },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      cefrLevel: true,
    },
  });
}

export async function getUserStats(userId: string) {
  const [user, answers, dueReviews, favorites, recentActivity] = await Promise.all([
    prisma.user.findUniqueOrThrow({ where: { id: userId } }),
    prisma.answerRecord.groupBy({
      by: ["isCorrect"],
      where: { userId },
      _count: true,
    }),
    prisma.srsCard.count({
      where: { userId, nextReviewAt: { lte: new Date() } },
    }),
    prisma.favorite.count({ where: { userId } }),
    prisma.activityDay.findMany({
      where: { userId },
      orderBy: { date: "desc" },
      take: 30,
    }),
  ]);

  const correct = answers.find((a) => a.isCorrect)?._count ?? 0;
  const incorrect = answers.find((a) => !a.isCorrect)?._count ?? 0;
  const total = correct + incorrect;

  return {
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      cefrLevel: user.cefrLevel,
      xp: user.xp,
      streakDays: user.streakDays,
      longestStreak: user.longestStreak,
      dailyGoalMinutes: user.dailyGoalMinutes,
      studyMinutesTotal: user.studyMinutesTotal,
      role: user.role,
    },
    accuracy: total === 0 ? 0 : correct / total,
    totalAnswers: total,
    dueReviews,
    favorites,
    recentActivity,
  };
}
