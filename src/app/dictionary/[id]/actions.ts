"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export async function toggleFavorite(wordId: string) {
  const session = await auth();
  if (!session?.user?.id) throw new Error("Unauthorized");

  const existing = await prisma.favorite.findUnique({
    where: {
      userId_wordId: { userId: session.user.id, wordId },
    },
  });

  if (existing) {
    await prisma.favorite.delete({
      where: { userId_wordId: { userId: session.user.id, wordId } },
    });
  } else {
    await prisma.favorite.create({
      data: { userId: session.user.id, wordId },
    });
  }

  revalidatePath(`/dictionary/${wordId}`);
}
