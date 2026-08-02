"use client";

import { useEffect, useState } from "react";
import { AppNav } from "@/components/app-nav";
import { SpeakButton } from "@/components/speak-button";
import { useSession } from "next-auth/react";

type Word = {
  id: string;
  displayForm: string;
  translationEn: string;
  translationPt: string;
};

export default function FlashcardsPage() {
  const { data } = useSession();
  const [words, setWords] = useState<Word[]>([]);
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    void (async () => {
      const res = await fetch("/api/dictionary?page=1");
      const payload = await res.json();
      if (res.ok) setWords(payload.words);
    })();
  }, []);

  const word = words[index];

  return (
    <div className="min-h-screen">
      <AppNav userName={data?.user?.name} />
      <main className="mx-auto max-w-xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Flashcards</h1>
        <p className="mt-2 text-[var(--muted)]">Tap to flip between German and meaning.</p>

        {!word ? (
          <p className="mt-8 text-sm text-[var(--muted)]">Loading cards…</p>
        ) : (
          <div className="mt-8">
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="flex min-h-56 w-full flex-col items-center justify-center rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-8 text-center shadow-[var(--shadow)]"
            >
              {!flipped ? (
                <span className="font-[family-name:var(--font-display)] text-4xl">{word.displayForm}</span>
              ) : (
                <span className="text-xl">
                  {word.translationEn}
                  <span className="mt-2 block text-sm text-[var(--muted)]">{word.translationPt}</span>
                </span>
              )}
            </button>
            <div className="mt-4 flex items-center justify-between">
              <SpeakButton text={word.displayForm} />
              <button
                type="button"
                className="rounded-md bg-[var(--teal)] px-4 py-2 text-sm text-[var(--paper)]"
                onClick={() => {
                  setFlipped(false);
                  setIndex((i) => (i + 1) % words.length);
                }}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
