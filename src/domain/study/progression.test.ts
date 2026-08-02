import { describe, expect, it } from "vitest";
import { computeStage, scoreExerciseForProfile, stageConfig } from "@/domain/study/progression";
import { rankGermanVoices } from "@/domain/voice/tts";

describe("progression", () => {
  it("keeps new learners on stage 1", () => {
    expect(
      computeStage({
        xp: 20,
        accuracy: 1,
        totalAnswers: 4,
        masteredWords: 0,
        cefrLevel: "A1",
      }),
    ).toBe(1);
  });

  it("advances stage with stronger performance", () => {
    expect(
      computeStage({
        xp: 200,
        accuracy: 0.8,
        totalAnswers: 40,
        masteredWords: 5,
        cefrLevel: "A2",
      }),
    ).toBe(3);
  });

  it("caps stage for A1 learners", () => {
    expect(
      computeStage({
        xp: 200,
        accuracy: 0.8,
        totalAnswers: 40,
        masteredWords: 5,
        cefrLevel: "A1",
      }),
    ).toBe(2);
  });

  it("prefers denser exercises for higher stages", () => {
    const profile = {
      stage: 4 as const,
      ...stageConfig(4),
      accuracy: 0.8,
      totalAnswers: 50,
      masteredWords: 8,
      xp: 400,
    };

    const sparse = scoreExerciseForProfile(
      { germanSegments: ["Brot"], difficulty: 1, cefrLevel: "A1" },
      profile,
    );
    const dense = scoreExerciseForProfile(
      { germanSegments: ["Brot", "Milch"], difficulty: 3, cefrLevel: "A2" },
      profile,
    );
    expect(dense).toBeGreaterThan(sparse);
  });
});

describe("tts voice ranking", () => {
  it("prefers neural German voices over robotic desktop voices", () => {
    const voices = [
      {
        name: "Microsoft David Desktop - English",
        lang: "en-US",
        voiceURI: "david",
        localService: true,
        default: false,
      },
      {
        name: "Microsoft Hedda Online (Natural) - German",
        lang: "de-DE",
        voiceURI: "hedda-online",
        localService: false,
        default: false,
      },
      {
        name: "Google Deutsch",
        lang: "de-DE",
        voiceURI: "google-de",
        localService: false,
        default: false,
      },
      {
        name: "Microsoft Speech Desktop - German",
        lang: "de-DE",
        voiceURI: "desktop-de",
        localService: true,
        default: false,
      },
    ] as SpeechSynthesisVoice[];

    const ranked = rankGermanVoices(voices);
    expect(ranked[0]?.voiceURI).toMatch(/hedda-online|google-de/);
    expect(ranked.map((v) => v.voiceURI)).not.toContain("david");
  });
});
