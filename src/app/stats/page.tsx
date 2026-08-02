import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { auth } from "@/lib/auth";
import { getUserStats } from "@/domain/user/user-service";

export default async function StatsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const stats = await getUserStats(session.user.id);

  return (
    <div className="min-h-screen">
      <AppNav userName={stats.user.name} />
      <main className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Statistics</h1>
        <p className="mt-2 text-[var(--muted)]">Your learning trajectory at a glance.</p>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Accuracy", value: `${Math.round(stats.accuracy * 100)}%` },
            { label: "Answers", value: String(stats.totalAnswers) },
            { label: "Study minutes", value: String(stats.user.studyMinutesTotal) },
            { label: "Longest streak", value: `${stats.user.longestStreak}d` },
          ].map((item) => (
            <div key={item.label} className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5">
              <p className="text-xs uppercase tracking-wider text-[var(--muted)]">{item.label}</p>
              <p className="mt-2 font-[family-name:var(--font-display)] text-3xl">{item.value}</p>
            </div>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="font-[family-name:var(--font-display)] text-2xl">Activity calendar</h2>
          <div className="mt-4 grid grid-cols-7 gap-2 sm:max-w-xl">
            {stats.recentActivity.length === 0 ? (
              <p className="col-span-7 text-sm text-[var(--muted)]">No activity yet. Start a session.</p>
            ) : (
              stats.recentActivity
                .slice()
                .reverse()
                .map((day) => (
                  <div
                    key={day.id}
                    title={`${day.date.toISOString().slice(0, 10)} · ${day.exercisesDone} exercises`}
                    className="aspect-square rounded-md border border-[var(--line)]"
                    style={{
                      background: `rgba(15, 92, 82, ${Math.min(1, 0.15 + day.exercisesDone * 0.12)})`,
                    }}
                  />
                ))
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
