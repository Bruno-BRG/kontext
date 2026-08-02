import { NextResponse } from "next/server";
import { registerUser } from "@/domain/user/user-service";
import { logger } from "@/lib/logger";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const user = await registerUser(body);
    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    logger.warn({ err: error }, "register failed");
    const message = error instanceof Error ? error.message : "Registration failed";
    const status = message.includes("already") ? 409 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
