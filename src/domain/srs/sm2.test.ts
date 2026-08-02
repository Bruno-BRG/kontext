import { describe, expect, it } from "vitest";
import { applySm2, qualityFromCorrect } from "@/domain/srs/sm2";
import { validateGeneratedExercise } from "@/domain/ai/validate-exercise";
import { scorePronunciation } from "@/domain/voice/stt";
import { extractGermanForTts } from "@/domain/voice/tts";

describe("SM-2", () => {
  it("schedules longer intervals after successful reviews", () => {
    const first = applySm2(
      { easeFactor: 2.5, intervalDays: 0, repetitions: 0, lapses: 0 },
      4,
    );
    expect(first.repetitions).toBe(1);
    expect(first.intervalDays).toBe(1);

    const second = applySm2(first, 5);
    expect(second.repetitions).toBe(2);
    expect(second.intervalDays).toBe(6);
  });

  it("resets repetitions on failure", () => {
    const failed = applySm2(
      { easeFactor: 2.5, intervalDays: 6, repetitions: 2, lapses: 0 },
      1,
    );
    expect(failed.repetitions).toBe(0);
    expect(failed.lapses).toBe(1);
  });

  it("maps correctness to quality", () => {
    expect(qualityFromCorrect(false)).toBe(1);
    expect(qualityFromCorrect(true, 1000)).toBe(5);
  });
});

describe("AI exercise validation", () => {
  it("accepts a well-formed context exercise", () => {
    const result = validateGeneratedExercise({
      promptHtml: "I need to buy some <de>Brot</de> for breakfast.",
      promptText: "I need to buy some Brot for breakfast.",
      fullTranslationEn: "I need to buy some bread for breakfast.",
      explanationEn: "Brot means bread. Neuter noun: das Brot.",
      options: ["Bread", "Milk", "Coffee", "Cheese"],
      correctIndex: 0,
      germanSegments: ["Brot"],
    });
    expect(result.ok).toBe(true);
  });

  it("rejects ambiguous duplicate options", () => {
    const result = validateGeneratedExercise({
      promptHtml: "I need <de>Brot</de>.",
      promptText: "I need Brot.",
      fullTranslationEn: "I need bread.",
      explanationEn: "Brot means bread.",
      options: ["Bread", "Bread", "Milk", "Coffee"],
      correctIndex: 0,
      germanSegments: ["Brot"],
    });
    expect(result.ok).toBe(false);
  });
});

describe("voice helpers", () => {
  it("extracts German segments for TTS", () => {
    const html = "Buy <de>Brot</de> and <de>Milch</de>.";
    expect(extractGermanForTts(html, "german-only")).toBe("Brot. Milch");
    expect(extractGermanForTts(html, "full")).toBe("Buy Brot and Milch.");
  });

  it("scores pronunciation approximately", () => {
    const score = scorePronunciation("das Brot", "das Brot");
    expect(score.similarity).toBe(1);
    expect(score.estimateNote.toLowerCase()).toContain("estimate");
  });
});
