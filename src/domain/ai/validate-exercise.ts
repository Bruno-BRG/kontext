import { z } from "zod";

export const generatedContextExerciseSchema = z.object({
  promptHtml: z.string().min(10).refine((s) => /<de>.*?<\/de>/i.test(s), {
    message: "promptHtml must mark German segments with <de>...</de>",
  }),
  promptText: z.string().min(10),
  fullTranslationEn: z.string().min(5),
  fullTranslationPt: z.string().min(5).optional(),
  explanationEn: z.string().min(10),
  explanationPt: z.string().optional(),
  options: z.array(z.string().min(1)).length(4),
  correctIndex: z.number().int().min(0).max(3),
  germanSegments: z.array(z.string().min(1)).min(1).max(4),
});

export type GeneratedContextExercise = z.infer<typeof generatedContextExerciseSchema>;

export function validateGeneratedExercise(raw: unknown) {
  const parsed = generatedContextExerciseSchema.safeParse(raw);
  if (!parsed.success) {
    return { ok: false as const, errors: parsed.error.issues.map((i) => i.message) };
  }

  const data = parsed.data;
  const uniqueOptions = new Set(data.options.map((o) => o.trim().toLowerCase()));
  if (uniqueOptions.size < 4) {
    return { ok: false as const, errors: ["Options must be unique"] };
  }

  const germanInPrompt = [...data.promptHtml.matchAll(/<de>(.*?)<\/de>/gi)].map((m) => m[1]);
  if (germanInPrompt.length === 0) {
    return { ok: false as const, errors: ["No German segments found"] };
  }

  for (const segment of data.germanSegments) {
    if (!germanInPrompt.some((g) => g.toLowerCase() === segment.toLowerCase())) {
      return {
        ok: false as const,
        errors: [`Segment "${segment}" missing from promptHtml`],
      };
    }
  }

  return { ok: true as const, data };
}
