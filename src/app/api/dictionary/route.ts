import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { dictionarySearchSchema } from "@/lib/validators";

export async function GET(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const parsed = dictionarySearchSchema.parse({
    q: searchParams.get("q") ?? undefined,
    category: searchParams.get("category") ?? undefined,
    level: searchParams.get("level") ?? undefined,
    page: searchParams.get("page") ?? 1,
  });

  const pageSize = 20;
  const where = {
    status: "APPROVED" as const,
    ...(parsed.level ? { cefrLevel: parsed.level } : {}),
    ...(parsed.category ? { category: { slug: parsed.category } } : {}),
    ...(parsed.q
      ? {
          OR: [
            { lemma: { contains: parsed.q, mode: "insensitive" as const } },
            { displayForm: { contains: parsed.q, mode: "insensitive" as const } },
            { translationEn: { contains: parsed.q, mode: "insensitive" as const } },
            { translationPt: { contains: parsed.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, words] = await Promise.all([
    prisma.word.count({ where }),
    prisma.word.findMany({
      where,
      include: { category: true, examples: true },
      orderBy: { displayForm: "asc" },
      skip: (parsed.page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return NextResponse.json({
    total,
    page: parsed.page,
    pageSize,
    words,
  });
}
