"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme-provider";

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      title={isDark ? "Light theme" : "Dark theme"}
      className={
        compact
          ? "inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--line)] bg-[var(--wash)] text-[var(--ink)]"
          : "inline-flex items-center gap-2 rounded-md border border-[var(--line)] bg-[var(--wash)] px-3 py-1.5 text-xs text-[var(--ink)]"
      }
    >
      {isDark ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
      {!compact ? <span>{isDark ? "Light" : "Dark"}</span> : null}
    </button>
  );
}
