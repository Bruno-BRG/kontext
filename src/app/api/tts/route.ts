import { NextResponse } from "next/server";
import { z } from "zod";
import { auth } from "@/lib/auth";
import {
  DEFAULT_GERMAN_VOICE,
  GERMAN_NEURAL_VOICES,
  synthesizeGermanSpeech,
} from "@/domain/voice/neural-tts";
import { logger } from "@/lib/logger";

const bodySchema = z.object({
  text: z.string().min(1).max(500),
  voice: z.string().optional(),
  rate: z.number().min(0.7).max(1.15).optional(),
});

const recent = new Map<string, { count: number; resetAt: number }>();

function rateLimit(userId: string, limit = 60) {
  const now = Date.now();
  const entry = recent.get(userId);
  if (!entry || entry.resetAt < now) {
    recent.set(userId, { count: 1, resetAt: now + 60_000 });
    return true;
  }
  if (entry.count >= limit) return false;
  entry.count += 1;
  return true;
}

export async function GET() {
  return NextResponse.json({
    provider: "microsoft-neural-de",
    defaultVoice: DEFAULT_GERMAN_VOICE,
    voices: GERMAN_NEURAL_VOICES,
  });
}

export async function POST(request: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!rateLimit(session.user.id)) {
    return NextResponse.json({ error: "Too many voice requests" }, { status: 429 });
  }

  try {
    const parsed = bodySchema.parse(await request.json());
    const result = await synthesizeGermanSpeech(parsed);

    return new NextResponse(new Uint8Array(result.audio), {
      status: 200,
      headers: {
        "Content-Type": result.contentType,
        "Cache-Control": "private, max-age=86400, immutable",
        "X-Kontext-Voice": result.voice,
        "X-Kontext-Cache": result.cacheHit ? "HIT" : "MISS",
        ETag: `"${result.cacheKey}"`,
      },
    });
  } catch (error) {
    logger.error({ err: error }, "neural TTS failed");
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "TTS failed" },
      { status: 400 },
    );
  }
}
