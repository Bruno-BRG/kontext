import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { SpeakButton } from "@/components/speak-button";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function ReviewPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const due = await prisma.srsCard.findMany({
    where: {
      userId: session.user.id,
      nextReviewAt: { lte: new Date() },
    },
    include: { word: true },
    orderBy: { nextReviewAt: "asc" },
    take: 30,
  });

  const mistakes = await prisma.answerRecord.findMany({
    where: { userId: session.user.id, isCorrect: false, wordId: { not: null } },
    include: { word: true },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  return (
    <div className="min-h-screen">
      <AppNav userName={session.user.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Review</h1>
        <p className="mt-2 text-[var(--muted)]">
          Spaced repetition queue and recent mistakes.
        </p>

        <section className="mt-8">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-[family-name:var(--font-display)] text-2xl">Due now ({due.length})</h2>
            <Link href="/study" className="rounded-md bg-[var(--teal)] px-4 py-2 text-sm text-[var(--paper)]">
              Practice in context
            </Link>
          </div>
          <div className="mt-4 grid gap-3">
            {due.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">Nothing due. Great timing.</p>
            ) : (
              due.map((card) => (
                <div key={card.id} className="rounded-xl border border-[var(--line)] bg-[var(--paper)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-[family-name:var(--font-display)] text-xl">{card.word.displayForm}</p>
                      <p className="text-sm text-[var(--muted)]">
                        {card.word.translationEn} · {card.status} · interval {card.intervalDays}d
                      </p>
                    </div>
                    <SpeakButton text={card.word.displayForm} />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="mt-10">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Recent mistakes</h2>
          <div className="mt-4 grid gap-3">
            {mistakes.length === 0 ? (
              <p className="text-sm text-[var(--muted)]">No mistakes recorded yet.</p>
            ) : (
              mistakes.map((item) => (
                <div key={item.id} className="rounded-xl border border-[var(--line)] bg-[var(--wash)]/50 p-4">
                  <p className="font-medium">{item.word?.displayForm ?? "Word"}</p>
                  <p className="text-sm text-[var(--muted)]">{item.word?.translationEn}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
