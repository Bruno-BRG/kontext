import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { SpeakButton } from "@/components/speak-button";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { toggleFavorite } from "./actions";

export default async function WordDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const { id } = await params;

  const word = await prisma.word.findUnique({
    where: { id },
    include: { examples: true, category: true },
  });
  if (!word || word.status !== "APPROVED") notFound();

  const favorite = await prisma.favorite.findUnique({
    where: {
      userId_wordId: { userId: session.user.id, wordId: word.id },
    },
  });

  return (
    <div className="min-h-screen">
      <AppNav userName={session.user.name} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <Link href="/dictionary" className="text-sm text-[var(--muted)]">
          ← Dictionary
        </Link>
        <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl">{word.displayForm}</h1>
        <p className="mt-2 text-lg text-[var(--muted)]">
          {word.translationEn} · {word.translationPt}
        </p>
        <div className="mt-4">
          <SpeakButton text={word.displayForm} />
        </div>

        <dl className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
            <dt className="text-xs uppercase tracking-wider text-[var(--muted)]">Grammar</dt>
            <dd className="mt-1">
              {word.partOfSpeech}
              {word.gender !== "NONE" ? ` · ${word.gender.toLowerCase()}` : ""}
              {word.article ? ` · ${word.article}` : ""}
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
            <dt className="text-xs uppercase tracking-wider text-[var(--muted)]">Plural / IPA</dt>
            <dd className="mt-1">
              {word.plural ?? "—"}
              {word.ipa ? ` · ${word.ipa}` : ""}
            </dd>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
            <dt className="text-xs uppercase tracking-wider text-[var(--muted)]">Level</dt>
            <dd className="mt-1">{word.cefrLevel}</dd>
          </div>
          <div className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
            <dt className="text-xs uppercase tracking-wider text-[var(--muted)]">Category</dt>
            <dd className="mt-1">{word.category?.nameEn ?? "—"}</dd>
          </div>
        </dl>

        <section className="mt-8">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Examples</h2>
          <ul className="mt-3 space-y-3">
            {word.examples.map((ex) => (
              <li key={ex.id} className="rounded-xl bg-[var(--wash)]/70 p-4">
                <p className="font-medium">{ex.sentenceDe}</p>
                <p className="text-sm text-[var(--muted)]">{ex.sentenceEn}</p>
                {ex.sentencePt ? <p className="text-sm text-[var(--muted)]">{ex.sentencePt}</p> : null}
                <div className="mt-2">
                  <SpeakButton text={ex.sentenceDe} label="Listen example" />
                </div>
              </li>
            ))}
          </ul>
        </section>

        <div className="mt-8 flex flex-wrap gap-3">
          <form
            action={async () => {
              "use server";
              await toggleFavorite(word.id);
            }}
          >
            <button type="submit" className="rounded-md border border-[var(--line)] px-4 py-2 text-sm">
              {favorite ? "Remove favorite" : "Add to favorites"}
            </button>
          </form>
          <Link href="/study" className="rounded-md bg-[var(--teal)] px-4 py-2 text-sm text-[var(--paper)]">
            Start training
          </Link>
        </div>
      </main>
    </div>
  );
}
