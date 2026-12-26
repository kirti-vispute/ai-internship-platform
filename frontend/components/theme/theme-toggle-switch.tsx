"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/components/theme/theme-provider";
import { DEFAULT_APPEARANCE } from "@/lib/theme/theme-config";
import { cn } from "@/lib/utils";

export function ThemeToggleSwitch({ className }: { className?: string }) {
  const { appearance, setAppearance } = useTheme();

  // ThemeProvider's context value comes from DEFAULT_APPEARANCE during SSR
  // (no `document` to read a stored preference from), but from the <html>
  // attribute theme-init-script.tsx already wrote pre-paint on the client's
  // very first render -- so a returning visitor stored on "dark" diverges
  // from the server HTML at the exact moment hydration reads the checkbox's
  // `checked`, which React hydration-diffs unlike a plain CSS attribute
  // switch. Rendering the SSR-matching default until mounted, then swapping
  // to the real value in a normal (non-hydration) client render, sidesteps
  // the mismatch instead of just silencing the warning.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const isDark = mounted ? appearance === "dark" : DEFAULT_APPEARANCE === "dark";
  const Icon = isDark ? Moon : Sun;

  return (
    <label className={cn("inline-flex cursor-pointer", className)}>
      <input
        type="checkbox"
        className="peer sr-only"
        checked={isDark}
        onChange={(event) => setAppearance(event.target.checked ? "dark" : "light")}
        aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      />
      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--ds-border)] bg-[var(--ds-surface)] text-[var(--ds-muted)] transition hover:border-[var(--ds-border-strong)] hover:text-[var(--ds-text)] peer-focus-visible:ring-2 peer-focus-visible:ring-[var(--ds-focus-ring)]">
        <Icon aria-hidden className="h-4 w-4" />
      </span>
    </label>
  );
}
