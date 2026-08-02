import { EdgeTTS } from "edge-tts-universal";

export const GERMAN_NEURAL_VOICES = [
  {
    id: "de-DE-KatjaNeural",
    label: "Katja (German · female)",
    gender: "female" as const,
  },
  {
    id: "de-DE-ConradNeural",
    label: "Conrad (German · male)",
    gender: "male" as const,
  },
  {
    id: "de-DE-AmalaNeural",
    label: "Amala (German · female)",
    gender: "female" as const,
  },
  {
    id: "de-DE-KillianNeural",
    label: "Killian (German · male)",
    gender: "male" as const,
  },
  {
    id: "de-DE-SeraphinaMultilingualNeural",
    label: "Seraphina (German · female)",
    gender: "female" as const,
  },
] as const;

export type GermanNeuralVoiceId = (typeof GERMAN_NEURAL_VOICES)[number]["id"];

export const DEFAULT_GERMAN_VOICE: GermanNeuralVoiceId = "de-DE-KatjaNeural";

const voiceIds = new Set(GERMAN_NEURAL_VOICES.map((v) => v.id));

export function isGermanNeuralVoice(value: string): value is GermanNeuralVoiceId {
  return voiceIds.has(value as GermanNeuralVoiceId);
}

/** Map UI playback speed (0.7–1.15) to Edge TTS rate string. */
export function rateToEdgePercent(rate: number): string {
  const clamped = Math.min(1.15, Math.max(0.7, rate));
  // Edge baseline is a bit fast for learners; bias slightly slower.
  const percent = Math.round((clamped - 1) * 100 - 8);
  return `${percent >= 0 ? "+" : ""}${percent}%`;
}

export async function synthesizeGermanSpeech(params: {
  text: string;
  voice?: string;
  rate?: number;
}): Promise<{ audio: Buffer; contentType: string; voice: GermanNeuralVoiceId }> {
  const cleaned = params.text.replace(/\s+/g, " ").trim();
  if (!cleaned) {
    throw new Error("Text is required");
  }
  if (cleaned.length > 500) {
    throw new Error("Text is too long for pronunciation playback");
  }

  const voice = isGermanNeuralVoice(params.voice ?? "")
    ? (params.voice as GermanNeuralVoiceId)
    : DEFAULT_GERMAN_VOICE;

  const tts = new EdgeTTS(cleaned, voice, {
    rate: rateToEdgePercent(params.rate ?? 0.9),
    pitch: "+0Hz",
    volume: "+0%",
  });

  const result = await tts.synthesize();
  const audio = Buffer.from(await result.audio.arrayBuffer());
  if (audio.byteLength < 64) {
    throw new Error("TTS returned empty audio");
  }

  return {
    audio,
    contentType: "audio/mpeg",
    voice,
  };
}
