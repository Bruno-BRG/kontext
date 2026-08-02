"use client";

import { useState } from "react";
import { AppNav } from "@/components/app-nav";
import { ContextTrainer } from "@/components/context-trainer";
import { useSession } from "next-auth/react";

type ExerciseView = {
  id: string;
  promptHtml: string;
  promptText: string;
  options: string[];
  germanSegments: string[];
};

type ProgressionInfo = {
  stage: number;
  label: string;
  description: string;
  targetGermanCount: number;
  cefrCeiling: string;
};

const categories = [
  { slug: "", label: "All topics" },
  { slug: "food", label: "Food" },
  { slug: "home", label: "Home" },
  { slug: "work", label: "Work" },
  { slug: "travel", label: "Travel" },
  { slug: "tech", label: "Technology" },
  { slug: "emotions", label: "Emotions" },
  { slug: "conversation", label: "Conversation" },
];

export default function StudyPage() {
  const { data } = useSession();
  const [categorySlug, setCategorySlug] = useState("");
  const [count, setCount] = useState(8);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [exercises, setExercises] = useState<ExerciseView[]>([]);
  const [progression, setProgression] = useState<ProgressionInfo | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/study/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "CONTEXT",
          count,
          categorySlug: categorySlug || undefined,
        }),
      });
      const payload = await res.json();
      if (!res.ok) throw new Error(payload.error ?? "Could not start session");
      setSessionId(payload.sessionId);
      setExercises(payload.exercises);
      setProgression(payload.progression ?? null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen">
      <AppNav userName={data?.user?.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        {!sessionId ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow)] md:p-8">
            <p className="text-sm uppercase tracking-[0.2em] text-[var(--teal)]">Study session</p>
            <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl">Context training</h1>
            <p className="mt-2 text-[var(--muted)]">
              As you improve, more English words turn into German — and the vocabulary gets harder.
              Fresh sessions use AI to invent natural context sentences (with answers), so you don&apos;t
              get nonsense like &quot;bought an eleven&quot;.
            </p>

            <label className="mt-6 block text-sm">
              <span className="text-[var(--muted)]">Category</span>
              <select
                value={categorySlug}
                onChange={(e) => setCategorySlug(e.target.value)}
                className="mt-1 w-full rounded-md border border-[var(--line)] bg-transparent px-3 py-2"
              >
                {categories.map((c) => (
                  <option key={c.slug || "all"} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-4 block text-sm">
              <span className="text-[var(--muted)]">Questions</span>
              <input
                type="number"
                min={3}
                max={12}
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-[var(--line)] bg-transparent px-3 py-2"
              />
            </label>

            {error ? <p className="mt-4 text-sm text-rose-700">{error}</p> : null}

            <button
              type="button"
              disabled={busy}
              onClick={() => void start()}
              className="btn-primary mt-6 w-full disabled:opacity-60"
            >
              {busy ? "AI is writing your sentences…" : "Start session"}
            </button>
          </section>
        ) : (
          <div className="space-y-4">
            {progression ? (
              <div className="mx-auto max-w-2xl rounded-xl border border-[var(--line)] bg-[var(--wash)]/70 px-4 py-3 text-sm">
                <p className="font-medium text-[var(--ink)]">
                  Stage {progression.stage}: {progression.label}
                </p>
                <p className="text-[var(--muted)]">
                  {progression.description} Target density: ~{progression.targetGermanCount} German
                  word{progression.targetGermanCount > 1 ? "s" : ""} per sentence ({progression.cefrCeiling}
                  ).
                </p>
              </div>
            ) : null}
            <ContextTrainer sessionId={sessionId} exercises={exercises} />
          </div>
        )}
      </main>
    </div>
  );
}
