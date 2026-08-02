"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { AppNav } from "@/components/app-nav";
import { SpeakButton } from "@/components/speak-button";
import { useSession } from "next-auth/react";

type Word = {
  id: string;
  displayForm: string;
  translationEn: string;
  translationPt: string;
  partOfSpeech: string;
  cefrLevel: string;
  ipa: string | null;
  plural: string | null;
  category: { nameEn: string } | null;
};

export default function DictionaryPage() {
  const { data } = useSession();
  const [q, setQ] = useState("");
  const [words, setWords] = useState<Word[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      void (async () => {
        setBusy(true);
        const params = new URLSearchParams();
        if (q) params.set("q", q);
        const res = await fetch(`/api/dictionary?${params.toString()}`);
        const payload = await res.json();
        if (res.ok) {
          setWords(payload.words);
          setTotal(payload.total);
        }
        setBusy(false);
      })();
    }, 250);
    return () => clearTimeout(timer);
  }, [q]);

  return (
    <div className="min-h-screen">
      <AppNav userName={data?.user?.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Dictionary</h1>
        <p className="mt-2 text-[var(--muted)]">Search German words with articles, plurals, and examples.</p>

        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search lemma, translation…"
          className="mt-6 w-full max-w-xl rounded-md border border-[var(--line)] bg-[var(--paper)] px-4 py-2.5"
        />
        <p className="mt-2 text-sm text-[var(--muted)]">
          {busy ? "Searching…" : `${total} words`}
        </p>

        <div className="mt-6 grid gap-3">
          {words.map((word) => (
            <article
              key={word.id}
              className="rounded-2xl border border-[var(--line)] bg-[var(--paper)]/90 p-5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-[family-name:var(--font-display)] text-2xl">{word.displayForm}</h2>
                  <p className="text-sm text-[var(--muted)]">
                    {word.translationEn} · {word.translationPt}
                    {word.ipa ? ` · ${word.ipa}` : ""}
                  </p>
                  <p className="mt-1 text-xs uppercase tracking-wider text-[var(--muted)]">
                    {word.partOfSpeech} · {word.cefrLevel}
                    {word.category ? ` · ${word.category.nameEn}` : ""}
                    {word.plural ? ` · Plural: ${word.plural}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <SpeakButton text={word.displayForm} label="Listen" />
                  <Link
                    href={`/dictionary/${word.id}`}
                    className="rounded-md border border-[var(--line)] px-3 py-1.5 text-sm"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </article>
          ))}
        </div>
      </main>
    </div>
  );
}
