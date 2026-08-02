"use client";

type CacheEntry = {
  blob: Blob;
  objectUrl: string;
};

const memory = new Map<string, CacheEntry>();
const inflight = new Map<string, Promise<Blob>>();
const MAX_ENTRIES = 80;

function makeKey(text: string, voice: string, rate: number) {
  const snapped = Math.round(rate * 20) / 20;
  return `${voice}|${snapped}|${text.trim()}`;
}

function remember(key: string, blob: Blob) {
  if (memory.has(key)) {
    const previous = memory.get(key);
    if (previous) URL.revokeObjectURL(previous.objectUrl);
    memory.delete(key);
  }
  memory.set(key, { blob, objectUrl: URL.createObjectURL(blob) });
  while (memory.size > MAX_ENTRIES) {
    const oldestKey = memory.keys().next().value;
    if (!oldestKey) break;
    const oldest = memory.get(oldestKey);
    if (oldest) URL.revokeObjectURL(oldest.objectUrl);
    memory.delete(oldestKey);
  }
}

export function getCachedAudioUrl(text: string, voice: string, rate: number) {
  return memory.get(makeKey(text, voice, rate))?.objectUrl ?? null;
}

export async function fetchGermanAudio(params: {
  text: string;
  voice: string;
  rate: number;
}): Promise<string> {
  const key = makeKey(params.text, params.voice, params.rate);
  const cached = memory.get(key);
  if (cached) return cached.objectUrl;

  const pending = inflight.get(key);
  if (pending) {
    const blob = await pending;
    return memory.get(key)?.objectUrl ?? URL.createObjectURL(blob);
  }

  const job = (async () => {
    const res = await fetch("/api/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: params.text,
        voice: params.voice,
        rate: params.rate,
      }),
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error ?? "Could not generate German audio");
    }
    return res.blob();
  })();

  inflight.set(key, job);
  try {
    const blob = await job;
    remember(key, blob);
    return memory.get(key)!.objectUrl;
  } finally {
    inflight.delete(key);
  }
}

export function prefetchGermanAudio(params: {
  text: string;
  voice: string;
  rate: number;
}) {
  const key = makeKey(params.text, params.voice, params.rate);
  if (memory.has(key) || inflight.has(key) || !params.text.trim()) return;
  void fetchGermanAudio(params).catch(() => {
    // Prefetch is best-effort.
  });
}
