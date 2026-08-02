"use client";

import { useMemo, useState } from "react";
import { AppNav } from "@/components/app-nav";
import { SpeakButton } from "@/components/speak-button";
import { createBrowserStt, isSttSupported, scorePronunciation } from "@/domain/voice/stt";
import { useSession } from "next-auth/react";

const prompts = ["das Brot", "die Milch", "der Tisch", "Danke", "das Haus"];

export default function PronunciationPage() {
  const { data } = useSession();
  const [index, setIndex] = useState(0);
  const [transcript, setTranscript] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supported = useMemo(() => isSttSupported(), []);
  const expected = prompts[index];
  const score = transcript ? scorePronunciation(expected, transcript) : null;

  async function listen() {
    if (!supported) return;
    setError(null);
    setListening(true);
    setTranscript(null);
    try {
      const stt = createBrowserStt("de-DE");
      const result = await stt.listen();
      setTranscript(result.transcript);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not listen");
    } finally {
      setListening(false);
    }
  }

  return (
    <div className="min-h-screen">
      <AppNav userName={data?.user?.name} />
      <main className="mx-auto max-w-2xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Pronunciation lab</h1>
        <p className="mt-2 text-[var(--muted)]">
          Listen, speak, and compare. Scores are approximate estimates from browser speech recognition.
        </p>

        <div className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow)]">
          <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Say this</p>
          <p className="mt-3 font-[family-name:var(--font-display)] text-4xl">{expected}</p>
          <div className="mt-4">
            <SpeakButton text={expected} />
          </div>

          {!supported ? (
            <p className="mt-6 text-sm text-rose-700">
              Speech recognition is not available in this browser. Try Chrome/Edge on desktop.
            </p>
          ) : (
            <button
              type="button"
              onClick={() => void listen()}
              disabled={listening}
              className="mt-6 rounded-md bg-[var(--ink)] px-4 py-2.5 text-sm text-[var(--paper)] disabled:opacity-60"
            >
              {listening ? "Listening…" : "Record attempt"}
            </button>
          )}

          {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}

          {transcript && score ? (
            <div className="mt-6 space-y-2 border-t border-[var(--line)] pt-4">
              <p className="text-sm">
                Heard: <span className="font-medium">{transcript}</span>
              </p>
              <p className="text-sm">
                Similarity estimate: <strong>{Math.round(score.similarity * 100)}%</strong>
              </p>
              <p className="text-xs text-[var(--muted)]">{score.estimateNote}</p>
              {score.matchedTokens.length > 0 ? (
                <p className="text-sm text-emerald-700">Matched: {score.matchedTokens.join(", ")}</p>
              ) : null}
              {score.missedTokens.length > 0 ? (
                <p className="text-sm text-rose-700">Missed: {score.missedTokens.join(", ")}</p>
              ) : null}
            </div>
          ) : null}

          <button
            type="button"
            className="mt-6 text-sm text-[var(--teal)] underline"
            onClick={() => {
              setIndex((i) => (i + 1) % prompts.length);
              setTranscript(null);
              setError(null);
            }}
          >
            Next prompt
          </button>
        </div>
      </main>
    </div>
  );
}
