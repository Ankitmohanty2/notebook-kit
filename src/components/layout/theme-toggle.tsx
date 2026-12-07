"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useCallback, useLayoutEffect, useSyncExternalStore } from "react";
import {
  applyTheme,
  readThemePreference,
  resolveTheme,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/lib/storage/prefs-store";
import { cn } from "@/lib/utils";

const listeners = new Set<() => void>();

function subscribe(cb: () => void) {
  listeners.add(cb);
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readThemePreference() === "system") applyTheme("system");
    cb();
  };
  mq.addEventListener("change", onSystem);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    mq.removeEventListener("change", onSystem);
    window.removeEventListener("storage", cb);
  };
}

export function setThemePreference(pref: ThemePreference) {
  try {
    if (pref === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, pref);
  } catch {
    // Storage may be blocked; the theme still applies for this page view.
  }
  applyTheme(pref);
  listeners.forEach((l) => l());
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribe, readThemePreference, () => "system");
}

/** Re-applies the stored theme after React's dev-mode remount clears the attribute set by the inline script. */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyTheme(readThemePreference());
  }, []);
  return null;
}

const ORDER: ThemePreference[] = ["system", "light", "dark"];
const ICON = { system: Monitor, light: Sun, dark: Moon } as const;
const LABEL = { system: "System theme", light: "Light theme", dark: "Dark theme" } as const;

function readResolvedTheme(): "light" | "dark" {
  if (typeof window === "undefined") return "light";
  return resolveTheme(readThemePreference());
}

/** Active light/dark appearance (resolves system from OS preference). */
export function useResolvedTheme(): "light" | "dark" {
  return useSyncExternalStore(subscribe, readResolvedTheme, () => "light");
}

/** Small swatch: one dot for light/dark, paired dots for system. */
export function ThemeDot({ mode, className }: { mode: ThemePreference; className?: string }) {
  if (mode === "system") {
    return (
      <span className={cn("inline-flex items-center gap-px", className)} aria-hidden="true">
        <span className="size-2 rounded-full border-2 border-ink bg-paper shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]" />
        <span className="size-2 rounded-full border-2 border-ink bg-ink" />
      </span>
    );
  }
  return (
    <span
      className={cn(
        "size-2 shrink-0 rounded-full border-2 border-ink",
        mode === "light" ? "bg-paper shadow-[inset_0_0_0_1px_rgba(0,0,0,0.06)]" : "bg-ink",
        className,
      )}
      aria-hidden="true"
    />
  );
}

export function ThemeToggle({ className }: { className?: string }) {
  const pref = useThemePreference();
  const resolved = useResolvedTheme();
  const cycle = useCallback(() => {
    const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
    setThemePreference(next);
  }, [pref]);
  const Icon = ICON[pref];
  const next = ORDER[(ORDER.indexOf(pref) + 1) % ORDER.length];
  return (
    <button
      type="button"
      onClick={cycle}
      aria-label={`${LABEL[pref]}. Switch to ${LABEL[next].toLowerCase()}`}
      title={pref === "system" ? `${LABEL[pref]} (${resolved} now)` : LABEL[pref]}
      className={cn("btn relative size-8 bg-surface px-0", className)}
    >
      <Icon className="size-4" aria-hidden="true" />
      <span
        className={cn(
          "absolute end-0.5 bottom-0.5 size-2 rounded-full border-2 border-ink",
          resolved === "light" ? "bg-paper shadow-[inset_0_0_0_1px_rgba(0,0,0,0.08)]" : "bg-ink",
        )}
        aria-hidden="true"
      />
    </button>
  );
}
