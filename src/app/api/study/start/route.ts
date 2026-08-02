import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { startSessionSchema } from "@/lib/validators";
import { startStudySession } from "@/domain/study/session-service";
import { logger } from "@/lib/logger";
import type { CefrLevel } from "@/generated/prisma/client";

export const maxDuration = 60;

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = startSessionSchema.parse(await request.json());
    const { session: studySession, profile, aiCount } = await startStudySession({
      userId: session.user.id,
      mode: body.mode,
      count: body.count,
      categorySlug: body.categorySlug,
      cefrLevel: session.user.cefrLevel as CefrLevel,
    });

    return NextResponse.json({
      sessionId: studySession.id,
      source: {
        aiGenerated: aiCount,
        fromBank: studySession.items.length - aiCount,
      },
      progression: {
        stage: profile.stage,
        label: profile.label,
        description: profile.description,
        targetGermanCount: profile.targetGermanCount,
        cefrCeiling: profile.cefrCeiling,
      },
      exercises: studySession.items.map((item) => ({
        id: item.exercise.id,
        promptHtml: item.exercise.promptHtml,
        promptText: item.exercise.promptText,
        options: item.exercise.options,
        germanSegments: item.exercise.germanSegments,
        difficulty: item.exercise.difficulty,
        createdByAi: item.exercise.createdByAi,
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
