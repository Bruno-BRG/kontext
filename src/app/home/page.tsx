import Link from "next/link";
import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { auth } from "@/lib/auth";
import { getUserStats } from "@/domain/user/user-service";

export default async function HomePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const stats = await getUserStats(session.user.id);

  return (
    <div className="min-h-screen">
      <AppNav userName={stats.user.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <p className="text-sm uppercase tracking-[0.2em] text-[var(--teal)]">Today</p>
        <h1 className="mt-2 font-[family-name:var(--font-display)] text-4xl text-[var(--ink)]">
          Hello{stats.user.name ? `, ${stats.user.name.split(" ")[0]}` : ""}
        </h1>
        <p className="mt-2 max-w-2xl text-[var(--muted)]">
          Keep building context. A short session today beats a long gap tomorrow.
        </p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Level", value: stats.user.cefrLevel },
            { label: "XP", value: String(stats.user.xp) },
            { label: "Streak", value: `${stats.user.streakDays} days` },
            { label: "Due reviews", value: String(stats.dueReviews) },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-[var(--line)] bg-[var(--paper)]/80 p-5">
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">{item.label}</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-3xl">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 grid gap-4 md:grid-cols-2">
          <Link
            href="/study"
            className="rounded-2xl bg-[var(--teal)] p-6 text-[var(--paper)] shadow-[var(--shadow)] transition hover:bg-[var(--teal-deep)]"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-white/70">Primary</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl">Context training</h2>
            <p className="mt-2 text-sm text-white/80">
              English sentences with German words. Choose the meaning. Learn by immersion.
            </p>
          </Link>
          <Link
            href="/dictionary"
            className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6 shadow-[var(--shadow)]"
          >
            <p className="text-xs uppercase tracking-[0.2em] text-[var(--muted)]">Explore</p>
            <h2 className="mt-2 font-[family-name:var(--font-display)] text-3xl">Dictionary</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Articles, plurals, examples, and pronunciation for every word.
            </p>
          </Link>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <Link href="/review" className="rounded-xl border border-[var(--line)] bg-[var(--wash)]/60 px-4 py-3 text-sm">
            Review due words
          </Link>
          <Link href="/pronunciation" className="rounded-xl border border-[var(--line)] bg-[var(--wash)]/60 px-4 py-3 text-sm">
            Pronunciation lab
          </Link>
          <Link href="/stats" className="rounded-xl border border-[var(--line)] bg-[var(--wash)]/60 px-4 py-3 text-sm">
            Progress stats
          </Link>
        </div>
      </main>
    </div>
  );
}
