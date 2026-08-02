"use client";

import { useEffect, useRef, useState } from "react";
import { extractGermanForTts } from "@/domain/voice/tts";
import { fetchGermanAudio, prefetchGermanAudio } from "@/domain/voice/tts-client-cache";
import { Loader2, Square, Volume2 } from "lucide-react";

type Props = {
  text: string;
  html?: string;
  label?: string;
};

type NeuralVoice = {
  id: string;
  label: string;
};

const VOICE_KEY = "kontext.tts.neuralVoice";
const RATE_KEY = "kontext.tts.rate";

function readStoredVoice() {
  if (typeof window === "undefined") return "de-DE-KatjaNeural";
  return window.localStorage.getItem(VOICE_KEY) ?? "de-DE-KatjaNeural";
}

function readStoredRate() {
  if (typeof window === "undefined") return 0.9;
  const stored = window.localStorage.getItem(RATE_KEY);
  return stored ? Number(stored) : 0.9;
}

export function SpeakButton({ text, html, label = "Listen" }: Props) {
  const [rate, setRate] = useState(readStoredRate);
  const [mode, setMode] = useState<"german-only" | "full">("german-only");
  const [speaking, setSpeaking] = useState(false);
  const [loading, setLoading] = useState(false);
  const [voices, setVoices] = useState<NeuralVoice[]>([]);
  const [voiceId, setVoiceId] = useState(readStoredVoice);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const payload = html ? extractGermanForTts(html, mode) : text;

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const res = await fetch("/api/tts");
        const data = await res.json();
        if (cancelled || !res.ok || !Array.isArray(data.voices)) return;
        setVoices(data.voices);
      } catch {
        if (!cancelled) {
          setVoices([
            { id: "de-DE-KatjaNeural", label: "Katja (German · female)" },
            { id: "de-DE-ConradNeural", label: "Conrad (German · male)" },
          ]);
        }
      }
    })();

    return () => {
      cancelled = true;
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Prefetch as soon as the text/voice/rate are known so Listen feels instant.
  useEffect(() => {
    if (!payload.trim()) return;
    prefetchGermanAudio({ text: payload, voice: voiceId, rate });
  }, [payload, voiceId, rate]);

  function stopPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    setSpeaking(false);
    setLoading(false);
  }

  async function speak() {
    setError(null);
    stopPlayback();
    setLoading(true);

    try {
      const url = await fetchGermanAudio({
        text: payload,
        voice: voiceId,
        rate,
      });
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => {
        setSpeaking(false);
        setLoading(false);
      };
      audio.onerror = () => {
        setError("Playback failed");
        stopPlayback();
      };
      setLoading(false);
      setSpeaking(true);
      await audio.play();
    } catch (err) {
      setError(err instanceof Error ? err.message : "TTS error");
      stopPlayback();
    }
  }

  const busy = loading || speaking;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => (busy ? stopPlayback() : void speak())}
        className="inline-flex items-center gap-2 rounded-md bg-[var(--teal)] px-3 py-1.5 text-sm font-medium text-[var(--on-primary)] transition hover:bg-[var(--teal-deep)]"
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : speaking ? (
          <Square className="h-3.5 w-3.5" />
        ) : (
          <Volume2 className="h-3.5 w-3.5" />
        )}
        {loading ? "Preparing…" : speaking ? "Stop" : label}
      </button>

      {voices.length > 0 ? (
        <label className="flex items-center gap-1 text-xs text-[var(--muted)]">
          German voice
          <select
            value={voiceId}
            onChange={(e) => {
              setVoiceId(e.target.value);
              window.localStorage.setItem(VOICE_KEY, e.target.value);
            }}
            className="max-w-[14rem] rounded border border-[var(--line)] bg-[var(--paper)] px-2 py-1 text-xs text-[var(--ink)]"
          >
            {voices.map((voice) => (
              <option key={voice.id} value={voice.id}>
                {voice.label}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <label className="flex items-center gap-1 text-xs text-[var(--muted)]">
        Speed
        <input
          type="range"
          min={0.7}
          max={1.15}
          step={0.05}
          value={rate}
          onChange={(e) => {
            const next = Number(e.target.value);
            setRate(next);
            window.localStorage.setItem(RATE_KEY, String(next));
          }}
          className="w-20"
        />
      </label>

      {html ? (
        <select
          value={mode}
          onChange={(e) => setMode(e.target.value as "german-only" | "full")}
          className="rounded border border-[var(--line)] bg-[var(--paper)] px-2 py-1 text-xs text-[var(--ink)]"
        >
          <option value="german-only">German only</option>
          <option value="full">Full sentence</option>
        </select>
      ) : null}

      {error ? <span className="text-xs text-rose-500">{error}</span> : null}
    </div>
  );
}
