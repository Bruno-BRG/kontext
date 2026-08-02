import { redirect } from "next/navigation";
import { AppNav } from "@/components/app-nav";
import { auth, signOut } from "@/lib/auth";
import { getUserStats } from "@/domain/user/user-service";

export default async function ProfilePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const stats = await getUserStats(session.user.id);

  return (
    <div className="min-h-screen">
      <AppNav userName={stats.user.name} />
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="font-[family-name:var(--font-display)] text-4xl">Profile</h1>
        <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-6">
          <p className="text-sm text-[var(--muted)]">Name</p>
          <p className="text-lg">{stats.user.name}</p>
          <p className="mt-4 text-sm text-[var(--muted)]">Email</p>
          <p className="text-lg">{stats.user.email}</p>
          <p className="mt-4 text-sm text-[var(--muted)]">CEFR level</p>
          <p className="text-lg">{stats.user.cefrLevel}</p>
          <p className="mt-4 text-sm text-[var(--muted)]">Role</p>
          <p className="text-lg">{stats.user.role}</p>
        </div>

        <form
          className="mt-6"
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/" });
          }}
        >
          <button type="submit" className="rounded-md border border-[var(--line)] px-4 py-2 text-sm">
            Sign out
          </button>
        </form>
      </main>
    </div>
  );
}
