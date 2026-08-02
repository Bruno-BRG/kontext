"use client";

import { useEffect, useRef, useState } from "react";
import { extractGermanForTts } from "@/domain/voice/tts";
import { Volume2, Square } from "lucide-react";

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
  const [voices, setVoices] = useState<NeuralVoice[]>([]);
  const [voiceId, setVoiceId] = useState(readStoredVoice);
  const [error, setError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const objectUrlRef = useRef<string | null>(null);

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
      stopPlayback();
    };
  }, []);

  function stopPlayback() {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setSpeaking(false);
  }

  async function speak() {
    const payload = html ? extractGermanForTts(html, mode) : text;
    setError(null);
    stopPlayback();
    setSpeaking(true);

    try {
      const res = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: payload,
          voice: voiceId,
          rate,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not generate German audio");
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      objectUrlRef.current = url;
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => stopPlayback();
      audio.onerror = () => {
        setError("Playback failed");
        stopPlayback();
      };
      await audio.play();
    } catch (err) {
      setError(err instanceof Error ? err.message : "TTS error");
      stopPlayback();
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => (speaking ? stopPlayback() : void speak())}
        className="inline-flex items-center gap-2 rounded-md bg-[#0f5c52] px-3 py-1.5 text-sm font-medium text-[#f7fbf9] transition hover:bg-[#0a3f39]"
      >
        {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        {speaking ? "Stop" : label}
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

      {error ? <span className="text-xs text-rose-700">{error}</span> : null}
    </div>
  );
}
