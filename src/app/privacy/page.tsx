import Link from "next/link";

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/" className="font-[family-name:var(--font-display)] text-2xl">
        Kontext
      </Link>
      <h1 className="mt-8 font-[family-name:var(--font-display)] text-4xl">Privacy policy</h1>
      <div className="mt-6 space-y-4 text-[var(--muted)]">
        <p>
          Kontext stores account data (email, name, progress, answers) to operate the learning experience.
          Passwords are hashed with bcrypt and never stored in plain text.
        </p>
        <p>
          Speech recordings used for pronunciation practice are processed temporarily and deleted after
          scoring, unless you explicitly authorize retention.
        </p>
        <p>
          API keys for AI and third-party services remain on the server. They are never exposed to the
          browser or committed to the repository.
        </p>
        <p>
          You may request account deletion by contacting the operator of your deployment. Study history
          and favorites associated with the account will be removed.
        </p>
      </div>
    </main>
  );
}
