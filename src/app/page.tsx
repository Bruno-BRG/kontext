import Link from "next/link";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";

export default async function LandingPage() {
  const session = await auth();
  if (session?.user) redirect("/home");

  return (
    <main className="relative flex flex-1 flex-col">
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-24 h-72 w-72 rounded-full bg-[var(--teal)]/10 blur-3xl" />
        <div className="absolute right-0 top-0 h-[70vh] w-[55vw] bg-[url('data:image/svg+xml,%3Csvg width=%2760%27 height=%2760%27 viewBox=%270 0 60 60%27 xmlns=%27http://www.w3.org/2000/svg%27%3E%3Cg fill=%27none%27 fill-rule=%27evenodd%27%3E%3Cg fill=%27%230f5c52%27 fill-opacity=%270.05%27%3E%3Cpath d=%27M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z%27/%3E%3C/g%3E%3C/g%3E%3C/svg%3E')]" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
        <span className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">Kontext</span>
        <div className="flex items-center gap-3 text-sm">
          <Link href="/login" className="text-[var(--muted)] hover:text-[var(--ink)]">
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-md bg-[var(--teal)] px-4 py-2 text-[var(--paper)] hover:bg-[var(--teal-deep)]"
          >
            Start learning
          </Link>
        </div>
      </header>

      <section className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 px-4 pb-16 pt-8 md:grid-cols-[1.1fr_0.9fr] md:pt-4">
        <div>
          <p className="text-sm uppercase tracking-[0.25em] text-[var(--teal)]">German in context</p>
          <h1 className="mt-4 font-[family-name:var(--font-display)] text-5xl leading-[1.05] text-[var(--ink)] md:text-6xl lg:text-7xl">
            Kontext
          </h1>
          <p className="mt-5 max-w-xl text-lg text-[var(--muted)]">
            Learn German the practical way: English sentences with German words woven in, instant feedback,
            spaced reviews, and pronunciation practice.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-md bg-[var(--ink)] px-5 py-3 text-sm text-[var(--paper)]"
            >
              Create free account
            </Link>
            <Link
              href="/login"
              className="rounded-md border border-[var(--line)] bg-[var(--paper)]/70 px-5 py-3 text-sm"
            >
              I already have an account
            </Link>
          </div>
        </div>

        <div className="relative min-h-[320px] overflow-hidden rounded-[28px] border border-[var(--line)] bg-[linear-gradient(160deg,#0f5c52_0%,#14221f_70%)] p-6 text-[var(--paper)] shadow-[var(--shadow)] md:min-h-[420px]">
          <p className="text-xs uppercase tracking-[0.2em] text-white/60">Example</p>
          <p className="mt-6 font-[family-name:var(--font-display)] text-3xl leading-snug md:text-4xl">
            I need to buy some <span className="text-[var(--amber-soft)]">Brot</span> for breakfast.
          </p>
          <div className="mt-10 grid gap-2">
            {["Bread", "Milk", "Coffee", "Cheese"].map((option, i) => (
              <div
                key={option}
                className={`rounded-xl border px-4 py-3 text-sm ${
                  i === 0
                    ? "border-emerald-300/50 bg-emerald-400/15"
                    : "border-white/10 bg-white/5"
                }`}
              >
                {option}
              </div>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
