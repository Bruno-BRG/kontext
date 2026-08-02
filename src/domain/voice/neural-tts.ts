import { createHash } from "node:crypto";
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

/** Snap rate to fewer buckets so cache hits more often. */
export function quantizeRate(rate: number): number {
  const clamped = Math.min(1.15, Math.max(0.7, rate));
  return Math.round(clamped * 20) / 20;
}

/** Map UI playback speed (0.7–1.15) to Edge TTS rate string. */
export function rateToEdgePercent(rate: number): string {
  const clamped = quantizeRate(rate);
  const percent = Math.round((clamped - 1) * 100 - 8);
  return `${percent >= 0 ? "+" : ""}${percent}%`;
}

export function normalizeTtsText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

export function buildTtsCacheKey(text: string, voice: string, rate: number) {
  const payload = `${voice}|${rateToEdgePercent(rate)}|${normalizeTtsText(text)}`;
  return createHash("sha1").update(payload).digest("hex");
}

type CachedSpeech = {
  audio: Buffer;
  contentType: string;
  voice: GermanNeuralVoiceId;
};

const MAX_CACHE_ENTRIES = 250;
const audioCache = new Map<string, CachedSpeech>();
const inflight = new Map<string, Promise<CachedSpeech>>();

function remember(key: string, value: CachedSpeech) {
  if (audioCache.has(key)) audioCache.delete(key);
  audioCache.set(key, value);
  while (audioCache.size > MAX_CACHE_ENTRIES) {
    const oldest = audioCache.keys().next().value;
    if (!oldest) break;
    audioCache.delete(oldest);
  }
}

async function synthesizeUncached(params: {
  text: string;
  voice: GermanNeuralVoiceId;
  rate: number;
}): Promise<CachedSpeech> {
  const tts = new EdgeTTS(params.text, params.voice, {
    rate: rateToEdgePercent(params.rate),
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
    voice: params.voice,
  };
}

export async function synthesizeGermanSpeech(params: {
  text: string;
  voice?: string;
  rate?: number;
}): Promise<CachedSpeech & { cacheHit: boolean; cacheKey: string }> {
  const cleaned = normalizeTtsText(params.text);
  if (!cleaned) {
    throw new Error("Text is required");
  }
  if (cleaned.length > 500) {
    throw new Error("Text is too long for pronunciation playback");
  }

  const voice = isGermanNeuralVoice(params.voice ?? "")
    ? (params.voice as GermanNeuralVoiceId)
    : DEFAULT_GERMAN_VOICE;
  const rate = quantizeRate(params.rate ?? 0.9);
  const cacheKey = buildTtsCacheKey(cleaned, voice, rate);

  const cached = audioCache.get(cacheKey);
  if (cached) {
    // Refresh LRU position.
    remember(cacheKey, cached);
    return { ...cached, cacheHit: true, cacheKey };
  }

  const pending = inflight.get(cacheKey);
  if (pending) {
    const shared = await pending;
    return { ...shared, cacheHit: true, cacheKey };
  }

  const job = synthesizeUncached({ text: cleaned, voice, rate })
    .then((result) => {
      remember(cacheKey, result);
      return result;
    })
    .finally(() => {
      inflight.delete(cacheKey);
    });

  inflight.set(cacheKey, job);
  const result = await job;
  return { ...result, cacheHit: false, cacheKey };
}
