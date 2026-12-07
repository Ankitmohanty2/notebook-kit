"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { THEME_STORAGE_KEY } from "./theme-key";

export { THEME_STORAGE_KEY };

export type ThemePreference = "system" | "light" | "dark";

export function resolveTheme(pref: ThemePreference): "light" | "dark" {
  if (pref !== "system") return pref;
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function applyTheme(pref: ThemePreference): void {
  document.documentElement.setAttribute("data-theme", resolveTheme(pref));
}

export function readThemePreference(): ThemePreference {
  try {
    const v = localStorage.getItem(THEME_STORAGE_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

interface PrefsState {
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (v: boolean) => void;
}

export const usePrefsStore = create<PrefsState>()(
  persist(
    (set) => ({
      sidebarCollapsed: false,
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
    }),
    // Rehydrated after mount (see ClientBootstrap) so server and first client render match.
    { name: "nk-prefs", skipHydration: true },
  ),
);

interface UiState {
  searchOpen: boolean;
  browseOpen: boolean;
  openSearch: () => void;
  setSearchOpen: (v: boolean) => void;
  setBrowseOpen: (v: boolean) => void;
}

/** Ephemeral UI state shared across the shell. */
export const useUiStore = create<UiState>((set) => ({
  searchOpen: false,
  browseOpen: false,
  openSearch: () => set({ searchOpen: true, browseOpen: false }),
  setSearchOpen: (searchOpen) => set({ searchOpen }),
  setBrowseOpen: (browseOpen) => set({ browseOpen }),
}));
