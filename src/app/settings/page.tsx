import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { auth } from "@/lib/auth";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="min-h-screen">
      <AppNav userName={session.user.name} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Settings</h1>
        <p className="mt-2 text-[var(--muted)]">
          Voice preferences are stored locally in the browser for TTS controls during study.
        </p>
        <div className="mt-6 space-y-4 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6">
          <div>
            <p className="text-sm font-medium">Daily goal</p>
            <p className="text-sm text-[var(--muted)]">Default: 10 minutes (editable in a later release).</p>
          </div>
          <div>
            <p className="text-sm font-medium">Privacy</p>
            <p className="text-sm text-[var(--muted)]">
              Voice recordings are deleted after processing unless you explicitly allow retention.{" "}
              <a href="/privacy" className="text-[var(--teal)] underline">
                Privacy policy
              </a>
            </p>
          </div>
          <div>
            <p className="text-sm font-medium">AI provider</p>
            <p className="text-sm text-[var(--muted)]">
              Content generation uses an abstracted provider (NVIDIA NIM / OpenAI-compatible / mock).
              API keys never ship to the browser.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
