import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export default async function AdminPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  if (session.user.role !== "ADMIN") redirect("/home");

  const [words, exercises, pendingAi, users, flagged] = await Promise.all([
    prisma.word.count(),
    prisma.exercise.count(),
    prisma.aiGeneratedContent.count({ where: { status: "PENDING_REVIEW" } }),
    prisma.user.count(),
    prisma.flaggedContent.count({ where: { resolved: false } }),
  ]);

  return (
    <div className="min-h-screen">
      <AppNav userName={session.user.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Admin</h1>
        <p className="mt-2 text-[var(--muted)]">
          Content curation and moderation. Expand CRUD screens as the catalog grows.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: "Words", value: words },
            { label: "Exercises", value: exercises },
            { label: "AI pending", value: pendingAi },
            { label: "Users", value: users },
            { label: "Flagged", value: flagged },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">{item.label}</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-3xl">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-2xl border border-[var(--line)] bg-[var(--wash)]/50 p-6 text-sm text-[var(--muted)]">
          <p>
            Seeded content is approved by default. AI-generated items enter <code>PENDING_REVIEW</code> and
            require validation before learners see them.
          </p>
          <p className="mt-3">
            Next admin iterations: editable word/exercise forms, bulk import, and AI review queue.
          </p>
          <Link href="/dictionary" className="mt-4 inline-block text-[var(--teal)] underline">
            Browse dictionary
          </Link>
        </div>
      </main>
    </div>
  );
}
