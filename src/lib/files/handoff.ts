"use client";

import { create } from "zustand";

interface HandoffState {
  /** Files picked on one page and opened in a tool; kept in memory only, never persisted. */
  files: File[];
  text: string | null;
  target: string | null;
  give: (target: string, files: File[], text?: string | null) => void;
  take: (target: string) => { files: File[]; text: string | null } | null;
}

export const useHandoffStore = create<HandoffState>((set, get) => ({
  files: [],
  text: null,
  target: null,
  give(target, files, text = null) {
    set({ target, files, text });
  },
  take(target) {
    const { target: t, files, text } = get();
    if (t !== target) return null;
    set({ target: null, files: [], text: null });
    return { files, text };
  },
}));
