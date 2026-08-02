import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { completeSession } from "@/domain/study/session-service";
import { logger } from "@/lib/logger";

const schema = z.object({
  sessionId: z.string().cuid(),
  durationSec: z.number().int().min(1).max(86_400),
});

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = schema.parse(await request.json());
    const result = await completeSession({
      userId: session.user.id,
      sessionId: body.sessionId,
      durationSec: body.durationSec,
    });
    return NextResponse.json({ session: result });
  } catch (error) {
    logger.error({ err: error }, "complete session failed");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to complete session" },
      { status: 400 },
    );
  }
}
