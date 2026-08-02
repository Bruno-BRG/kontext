import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { answerSchema } from "@/lib/validators";
import { submitAnswer } from "@/domain/study/session-service";
import { logger } from "@/lib/logger";

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = answerSchema.parse(await request.json());
    const result = await submitAnswer({
      userId: session.user.id,
      sessionId: body.sessionId,
      exerciseId: body.exerciseId,
      selectedIndex: body.selectedIndex,
      responseMs: body.responseMs,
    });
    return NextResponse.json(result);
  } catch (error) {
    logger.error({ err: error }, "answer failed");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to submit answer" },
      { status: 400 },
    );
  }
}
