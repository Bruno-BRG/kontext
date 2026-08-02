"use client";

import { useEffect, useRef, useState } from "react";
import { SpeakButton } from "@/components/speak-button";

type WordInfo = {
  id: string;
  displayForm: string;
  article: string | null;
  lemma: string;
  gender: string;
  plural: string | null;
  translationEn: string;
  translationPt: string;
  ipa: string | null;
  examples: { sentenceDe: string; sentenceEn: string; sentencePt: string | null }[];
};

type ExerciseView = {
  id: string;
  promptHtml: string;
  promptText: string;
  options: string[];
  germanSegments: string[];
};

type Feedback = {
  isCorrect: boolean;
  correctIndex: number;
  explanationEn: string;
  explanationPt: string | null;
  fullTranslationEn: string;
  fullTranslationPt: string | null;
  word: WordInfo | null;
  xpEarned: number;
};

function renderPrompt(html: string) {
  const parts = html.split(/(<de>.*?<\/de>)/gi);
  return parts.map((part, index) => {
    const match = part.match(/^<de>(.*?)<\/de>$/i);
    if (match) {
      return (
        <mark
          key={index}
          className="rounded-sm bg-[var(--amber-soft)] px-1 font-semibold text-[var(--amber)]"
        >
          {match[1]}
        </mark>
      );
    }
    return <span key={index}>{part}</span>;
  });
}

export function ContextTrainer({
  sessionId,
  exercises,
}: {
  sessionId: string;
  exercises: ExerciseView[];
}) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [score, setScore] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const startedAtRef = useRef(0);
  const questionStartedAtRef = useRef(0);

  useEffect(() => {
    startedAtRef.current = performance.now();
    questionStartedAtRef.current = performance.now();
  }, []);

  const current = exercises[index];

  async function submit(optionIndex: number) {
    if (busy || feedback) return;
    setSelected(optionIndex);
    setBusy(true);
    const elapsedMs = Math.max(0, Math.round(performance.now() - questionStartedAtRef.current));
    try {
      const res = await fetch("/api/study/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          exerciseId: current.id,
          selectedIndex: optionIndex,
          responseMs: elapsedMs,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Failed to submit");
      setFeedback(data);
      if (data.isCorrect) setScore((s) => s + 1);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Error");
      setSelected(null);
    } finally {
      setBusy(false);
    }
  }

  async function next() {
    if (index + 1 >= exercises.length) {
      setBusy(true);
      const durationSec = Math.max(
        1,
        Math.round((performance.now() - startedAtRef.current) / 1000),
      );
      await fetch("/api/study/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId,
          durationSec,
        }),
      });
      setBusy(false);
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
    setSelected(null);
    setFeedback(null);
    questionStartedAtRef.current = performance.now();
  }

  if (done) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-8 text-center shadow-[var(--shadow)]">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--muted)]">Session complete</p>
        <h2 className="mt-3 font-[family-name:var(--font-display)] text-4xl text-[var(--ink)]">
          {score}/{exercises.length}
        </h2>
        <p className="mt-2 text-[var(--muted)]">Nice work. Keep the streak going tomorrow.</p>
        <a
          href="/study"
          className="mt-6 inline-flex rounded-md bg-[var(--teal)] px-5 py-2.5 text-sm text-[var(--paper)]"
        >
          New session
        </a>
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between text-sm text-[var(--muted)]">
        <span>
          Question {index + 1} of {exercises.length}
        </span>
        <span>
          Score {score}/{index + (feedback ? 1 : 0)}
        </span>
      </div>

      <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow)] md:p-8">
        <p className="text-sm uppercase tracking-[0.18em] text-[var(--muted)]">Context</p>
        <p className="mt-4 font-[family-name:var(--font-display)] text-2xl leading-snug text-[var(--ink)] md:text-3xl">
          {renderPrompt(current.promptHtml)}
        </p>
        <div className="mt-4">
          <SpeakButton text={current.promptText} html={current.promptHtml} />
        </div>

        <p className="mt-8 text-sm text-[var(--muted)]">What does the German word mean?</p>
        <div className="mt-3 grid gap-2">
          {current.options.map((option, optionIndex) => {
            let style =
              "border-[var(--line)] hover:border-[var(--teal)] hover:bg-[var(--wash)]";
            if (feedback) {
              if (optionIndex === feedback.correctIndex) {
                style = "border-emerald-600 bg-emerald-50 text-emerald-900";
              } else if (optionIndex === selected) {
                style = "border-rose-500 bg-rose-50 text-rose-900";
              } else {
                style = "border-[var(--line)] opacity-60";
              }
            } else if (selected === optionIndex) {
              style = "border-[var(--teal)] bg-[var(--wash)]";
            }

            return (
              <button
                key={option}
                type="button"
                disabled={!!feedback || busy}
                onClick={() => void submit(optionIndex)}
                className={`rounded-xl border px-4 py-3 text-left transition ${style}`}
              >
                {option}
              </button>
            );
          })}
        </div>

        {feedback ? (
          <div className="mt-6 space-y-4 border-t border-[var(--line)] pt-6">
            <p className={`text-sm font-medium ${feedback.isCorrect ? "text-emerald-700" : "text-rose-700"}`}>
              {feedback.isCorrect ? "Correct" : "Not quite"} · +{feedback.xpEarned} XP
            </p>
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Full translation</p>
              <p className="mt-1 text-[var(--ink)]">{feedback.fullTranslationEn}</p>
              {feedback.fullTranslationPt ? (
                <p className="text-sm text-[var(--muted)]">{feedback.fullTranslationPt}</p>
              ) : null}
            </div>
            <div>
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">Explanation</p>
              <p className="mt-1 text-[var(--ink)]">{feedback.explanationEn}</p>
            </div>
            {feedback.word ? (
              <div className="rounded-xl bg-[var(--wash)] p-4">
                <p className="font-[family-name:var(--font-display)] text-xl text-[var(--ink)]">
                  {feedback.word.displayForm}
                </p>
                <p className="text-sm text-[var(--muted)]">
                  {feedback.word.translationEn} · {feedback.word.translationPt}
                  {feedback.word.ipa ? ` · ${feedback.word.ipa}` : ""}
                </p>
                {feedback.word.gender !== "NONE" ? (
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    Gender: {feedback.word.gender.toLowerCase()}
                    {feedback.word.plural ? ` · Plural: ${feedback.word.plural}` : ""}
                  </p>
                ) : null}
                <div className="mt-3">
                  <SpeakButton text={feedback.word.displayForm} label="Pronounce" />
                </div>
                {feedback.word.examples.length > 0 ? (
                  <ul className="mt-3 space-y-2 text-sm">
                    {feedback.word.examples.slice(0, 2).map((ex) => (
                      <li key={ex.sentenceDe}>
                        <span className="font-medium text-[var(--ink)]">{ex.sentenceDe}</span>
                        <span className="text-[var(--muted)]"> — {ex.sentenceEn}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => void next()}
              className="rounded-md bg-[var(--ink)] px-5 py-2.5 text-sm text-[var(--paper)]"
            >
              {index + 1 >= exercises.length ? "Finish" : "Next"}
            </button>
          </div>
        ) : null}
      </div>
    </section>
  );
}
