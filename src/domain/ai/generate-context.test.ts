import { describe, expect, it } from "vitest";
import { semanticValidateContextExercise } from "@/domain/ai/semantic-validate";
import { MockAiProvider } from "@/domain/ai/mock";
import { validateGeneratedExercise } from "@/domain/ai/validate-exercise";

describe("semanticValidateContextExercise", () => {
  it("rejects bought-a-number nonsense", () => {
    const base = {
      promptHtml: "She bought a <de>Elf</de> yesterday.",
      promptText: "She bought a Elf yesterday.",
      fullTranslationEn: "She bought a eleven yesterday.",
      explanationEn: "Elf means eleven.",
      options: ["Eleven", "Twelve", "Ten", "Nine"],
      correctIndex: 0,
      germanSegments: ["Elf"],
    };
    const result = semanticValidateContextExercise(base, {
      lemma: "Elf",
      translationEn: "eleven",
    });
    expect(result.ok).toBe(false);
  });

  it("accepts a natural number sentence", () => {
    const base = {
      promptHtml: "My sister turns <de>Elf</de> next month.",
      promptText: "My sister turns Elf next month.",
      fullTranslationEn: "My sister turns eleven next month.",
      explanationEn: "Elf means eleven.",
      options: ["Eleven", "Twelve", "Ten", "Nine"],
      correctIndex: 0,
      germanSegments: ["Elf"],
    };
    expect(validateGeneratedExercise(base).ok).toBe(true);
    const result = semanticValidateContextExercise(base, {
      lemma: "Elf",
      translationEn: "eleven",
    });
    expect(result.ok).toBe(true);
  });
});

describe("MockAiProvider context batch", () => {
  it("builds word-aware exercises for Elf and Arbeit", async () => {
    const provider = new MockAiProvider();
    const result = await provider.generate({
      json: true,
      messages: [
        {
          role: "user",
          content: `Generate 2 CONTEXT exercise(s)

Words:
${JSON.stringify([
  { lemma: "Elf", translationEn: "eleven", partOfSpeech: "NOUN", displayForm: "die Elf" },
  { lemma: "Arbeit", translationEn: "job", partOfSpeech: "NOUN", displayForm: "die Arbeit" },
])} `,
        },
      ],
    });

    const parsed = JSON.parse(result.content) as {
      exercises: Array<{ promptText: string; lemma: string; options: string[] }>;
    };
    expect(parsed.exercises).toHaveLength(2);
    expect(parsed.exercises[0]?.promptText.toLowerCase()).not.toContain("bought");
    expect(parsed.exercises[1]?.promptText.toLowerCase()).toContain("arbeit");
    expect(parsed.exercises[1]?.promptText.toLowerCase()).not.toContain("over there");
  });
});
