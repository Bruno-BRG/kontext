"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
import { cn } from "@/lib/utils";

const links = [
  { href: "/home", label: "Home" },
  { href: "/study", label: "Study" },
  { href: "/dictionary", label: "Dictionary" },
  { href: "/review", label: "Review" },
  { href: "/stats", label: "Stats" },
  { href: "/profile", label: "Profile" },
];

export function AppNav({ userName }: { userName?: string | null }) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--line)]/70 bg-[var(--paper)]/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/home" className="font-[family-name:var(--font-display)] text-xl tracking-tight text-[var(--ink)]">
          Kontext
        </Link>
        <nav className="hidden items-center gap-1 md:flex">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm transition",
                pathname.startsWith(link.href)
                  ? "bg-[var(--teal)] text-[var(--on-primary)]"
                  : "text-[var(--muted)] hover:bg-[var(--wash)] hover:text-[var(--ink)]",
              )}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-3">
          <ThemeToggle compact />
          <div className="text-sm text-[var(--muted)]">{userName ?? "Learner"}</div>
        </div>
      </div>
      <nav className="flex gap-1 overflow-x-auto border-t border-[var(--line)]/50 px-2 py-2 md:hidden">
        {links.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className={cn(
              "shrink-0 rounded-md px-3 py-1.5 text-xs",
              pathname.startsWith(link.href)
                ? "bg-[var(--teal)] text-[var(--on-primary)]"
                : "text-[var(--muted)]",
            )}
          >
            {link.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
