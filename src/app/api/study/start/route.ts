import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { startSessionSchema } from "@/lib/validators";
import { startStudySession } from "@/domain/study/session-service";
import { logger } from "@/lib/logger";
import type { CefrLevel } from "@/generated/prisma/client";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = startSessionSchema.parse(await request.json());
    const studySession = await startStudySession({
      userId: session.user.id,
      mode: body.mode,
      count: body.count,
      categorySlug: body.categorySlug,
      cefrLevel: session.user.cefrLevel as CefrLevel,
    });

    return NextResponse.json({
      sessionId: studySession.id,
      exercises: studySession.items.map((item) => ({
        id: item.exercise.id,
        promptHtml: item.exercise.promptHtml,
        promptText: item.exercise.promptText,
        options: item.exercise.options,
        germanSegments: item.exercise.germanSegments,
      })),
    });
  } catch (error) {
    logger.error({ err: error }, "start session failed");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to start session" },
      { status: 400 },
    );
  }
}
