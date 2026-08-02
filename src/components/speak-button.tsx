"use client";

import { useEffect, useMemo, useState } from "react";
import {
  createBrowserTts,
  extractGermanForTts,
  getStoredVoiceURI,
  storeVoiceURI,
} from "@/domain/voice/tts";
import { Volume2, Square } from "lucide-react";

type Props = {
  text: string;
  html?: string;
  label?: string;
};

export function SpeakButton({ text, html, label = "Listen" }: Props) {
  const tts = useMemo(() => createBrowserTts(), []);
  const [rate, setRate] = useState(0.88);
  const [mode, setMode] = useState<"german-only" | "full">("german-only");
  const [speaking, setSpeaking] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState<string>("");

  useEffect(() => {
    if (!tts.isSupported) return;

    const load = () => {
      const german = tts.getGermanVoices();
      setVoices(german);
      const stored = getStoredVoiceURI();
      const best = tts.pickBestGermanVoice(stored);
      if (best) {
        setVoiceURI(best.voiceURI);
        if (!stored) storeVoiceURI(best.voiceURI);
      }
    };

    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, [tts]);

  async function speak() {
    if (!tts.isSupported) return;
    const payload = html ? extractGermanForTts(html, mode) : text;
    setSpeaking(true);
    try {
      await tts.speak({
        text: payload,
        rate,
        lang: "de-DE",
        voiceURI: voiceURI || undefined,
      });
    } finally {
      setSpeaking(false);
    }
  }

  if (!tts.isSupported) {
    return <span className="text-xs text-[var(--muted)]">TTS unavailable</span>;
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={() => (speaking ? tts.stop() : void speak())}
        className="inline-flex items-center gap-2 rounded-md bg-[#0f5c52] px-3 py-1.5 text-sm font-medium text-[#f7fbf9] transition hover:bg-[#0a3f39]"
      >
        {speaking ? <Square className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
        {speaking ? "Stop" : label}
      </button>

      {voices.length > 0 ? (
        <label className="flex items-center gap-1 text-xs text-[var(--muted)]">
          Voice
          <select
            value={voiceURI}
            onChange={(e) => {
              setVoiceURI(e.target.value);
              storeVoiceURI(e.target.value);
            }}
            className="max-w-[11rem] rounded border border-[var(--line)] bg-[var(--paper)] px-2 py-1 text-xs text-[var(--ink)]"
          >
            {voices.map((voice) => (
              <option key={voice.voiceURI} value={voice.voiceURI}>
                {voice.name.replace(/^Microsoft\s+/i, "").replace(/\s+Online.*$/i, "")}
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
          onChange={(e) => setRate(Number(e.target.value))}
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
    </div>
  );
}
