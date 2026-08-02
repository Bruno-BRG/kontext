import { describe, expect, it } from "vitest";
import { isGermanNeuralVoice, rateToEdgePercent } from "@/domain/voice/neural-tts";

describe("neural German TTS helpers", () => {
  it("accepts known German neural voices", () => {
    expect(isGermanNeuralVoice("de-DE-KatjaNeural")).toBe(true);
    expect(isGermanNeuralVoice("en-US-AriaNeural")).toBe(false);
  });

  it("biases playback slightly slower for learners", () => {
    expect(rateToEdgePercent(1)).toBe("-8%");
    expect(rateToEdgePercent(0.9)).toBe("-18%");
  });
});
