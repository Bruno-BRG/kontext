"use client";

import Link from "next/link";
import { ThemeToggle } from "@/components/theme-toggle";

export function LandingHeader() {
  return (
    <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-5">
      <span className="font-[family-name:var(--font-display)] text-2xl text-[var(--ink)]">Kontext</span>
      <div className="flex items-center gap-3 text-sm">
        <ThemeToggle compact />
        <Link href="/login" className="font-medium text-[var(--muted)] hover:text-[var(--ink)]">
          Log in
        </Link>
        <Link href="/register" className="btn-primary !px-4 !py-2">
          Start learning
        </Link>
      </div>
    </header>
  );
}
