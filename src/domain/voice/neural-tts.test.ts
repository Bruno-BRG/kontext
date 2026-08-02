import { describe, expect, it } from "vitest";
import {
  buildTtsCacheKey,
  isGermanNeuralVoice,
  quantizeRate,
  rateToEdgePercent,
} from "@/domain/voice/neural-tts";

describe("neural German TTS helpers", () => {
  it("accepts known German neural voices", () => {
    expect(isGermanNeuralVoice("de-DE-KatjaNeural")).toBe(true);
    expect(isGermanNeuralVoice("en-US-AriaNeural")).toBe(false);
  });

  it("biases playback slightly slower for learners", () => {
    expect(rateToEdgePercent(1)).toBe("-8%");
    expect(rateToEdgePercent(0.9)).toBe("-18%");
  });

  it("quantizes rates for better cache hits", () => {
    expect(quantizeRate(0.91)).toBe(0.9);
    expect(quantizeRate(0.94)).toBe(0.95);
  });

  it("builds stable cache keys", () => {
    const a = buildTtsCacheKey("  das Brot ", "de-DE-KatjaNeural", 0.9);
    const b = buildTtsCacheKey("das Brot", "de-DE-KatjaNeural", 0.91);
    expect(a).toBe(b);
  });
});
