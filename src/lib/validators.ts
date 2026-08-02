import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2).max(80),
  email: z.string().email().max(255),
  password: z
    .string()
    .min(8)
    .max(128)
    .regex(/[A-Za-z]/, "Password must include a letter")
    .regex(/[0-9]/, "Password must include a number"),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export const answerSchema = z.object({
  sessionId: z.string().cuid(),
  exerciseId: z.string().cuid(),
  selectedIndex: z.number().int().min(0).max(10),
  responseMs: z.number().int().min(0).max(600_000).optional(),
});

export const startSessionSchema = z.object({
  mode: z
    .enum([
      "CONTEXT",
      "DE_TO_EN",
      "EN_TO_DE",
      "LISTEN_SELECT",
      "FLASHCARD",
      "ARTICLE",
      "ERROR_REVIEW",
    ])
    .default("CONTEXT"),
  categorySlug: z.string().optional(),
  count: z.number().int().min(3).max(20).default(8),
});

export const dictionarySearchSchema = z.object({
  q: z.string().max(80).optional(),
  category: z.string().optional(),
  level: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
  page: z.coerce.number().int().min(1).default(1),
});
