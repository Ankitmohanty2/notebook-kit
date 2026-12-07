"use client";

import { create } from "zustand";
import { getDb, LIMITS, type RecentFileRow } from "./db";

interface UserState {
  hydrated: boolean;
  persistent: boolean;
  favorites: string[];
  recentTools: { slug: string; usedAt: number }[];
  recentSearches: string[];
  recentFiles: RecentFileRow[];
  hydrate: () => Promise<void>;
  toggleFavorite: (slug: string) => Promise<void>;
  recordToolUse: (slug: string) => Promise<void>;
  recordSearch: (query: string) => Promise<void>;
  recordFile: (file: Omit<RecentFileRow, "id" | "openedAt">) => Promise<void>;
  clearRecentTools: () => Promise<void>;
  clearRecentFiles: () => Promise<void>;
  clearRecentSearches: () => Promise<void>;
  clearAll: () => Promise<void>;
}

async function safely<T>(fn: () => Promise<T>): Promise<T | undefined> {
  try {
    return await fn();
  } catch {
    return undefined;
  }
}

/**
 * Favourites and history live in IndexedDB; this store mirrors them for rendering.
 * When IndexedDB is unavailable the store still works in memory and `persistent` is false.
 */
export const useUserStore = create<UserState>((set, get) => ({
  hydrated: false,
  persistent: false,
  favorites: [],
  recentTools: [],
  recentSearches: [],
  recentFiles: [],

  async hydrate() {
    if (get().hydrated) return;
    const db = getDb();
    if (!db) {
      set({ hydrated: true, persistent: false });
      return;
    }
    const loaded = await safely(async () => {
      const [favorites, recentTools, recentSearches, recentFiles] = await Promise.all([
        db.favorites.orderBy("addedAt").toArray(),
        db.recentTools.orderBy("usedAt").reverse().limit(LIMITS.recentTools).toArray(),
        db.recentSearches.orderBy("at").reverse().limit(LIMITS.recentSearches).toArray(),
        db.recentFiles.orderBy("openedAt").reverse().limit(LIMITS.recentFiles).toArray(),
      ]);
      return { favorites, recentTools, recentSearches, recentFiles };
    });
    if (!loaded) {
      set({ hydrated: true, persistent: false });
      return;
    }
    set({
      hydrated: true,
      persistent: true,
      favorites: loaded.favorites.map((f) => f.slug),
      recentTools: loaded.recentTools,
      recentSearches: loaded.recentSearches.map((s) => s.query),
      recentFiles: loaded.recentFiles,
    });
  },

  async toggleFavorite(slug) {
    const isFav = get().favorites.includes(slug);
    set({ favorites: isFav ? get().favorites.filter((s) => s !== slug) : [...get().favorites, slug] });
    const db = getDb();
    if (!db || !get().persistent) return;
    await safely(async () => {
      if (isFav) await db.favorites.delete(slug);
      else await db.favorites.put({ slug, addedAt: Date.now() });
    });
  },

  async recordToolUse(slug) {
    const usedAt = Date.now();
    const next = [{ slug, usedAt }, ...get().recentTools.filter((r) => r.slug !== slug)].slice(0, LIMITS.recentTools);
    set({ recentTools: next });
    const db = getDb();
    if (!db || !get().persistent) return;
    await safely(async () => {
      await db.recentTools.put({ slug, usedAt });
      const stale = await db.recentTools.orderBy("usedAt").reverse().offset(LIMITS.recentTools).primaryKeys();
      if (stale.length) await db.recentTools.bulkDelete(stale);
    });
  },

  async recordSearch(query) {
    const q = query.trim();
    if (!q) return;
    set({ recentSearches: [q, ...get().recentSearches.filter((s) => s !== q)].slice(0, LIMITS.recentSearches) });
    const db = getDb();
    if (!db || !get().persistent) return;
    await safely(async () => {
      await db.recentSearches.put({ query: q, at: Date.now() });
      const stale = await db.recentSearches.orderBy("at").reverse().offset(LIMITS.recentSearches).primaryKeys();
      if (stale.length) await db.recentSearches.bulkDelete(stale);
    });
  },

  async recordFile(file) {
    const row: RecentFileRow = { ...file, id: `${file.name}:${file.size}`, openedAt: Date.now() };
    set({ recentFiles: [row, ...get().recentFiles.filter((f) => f.id !== row.id)].slice(0, LIMITS.recentFiles) });
    const db = getDb();
    if (!db || !get().persistent) return;
    await safely(async () => {
      await db.recentFiles.put(row);
      const stale = await db.recentFiles.orderBy("openedAt").reverse().offset(LIMITS.recentFiles).primaryKeys();
      if (stale.length) await db.recentFiles.bulkDelete(stale);
    });
  },

  async clearRecentTools() {
    set({ recentTools: [] });
    await safely(async () => getDb()?.recentTools.clear());
  },
  async clearRecentFiles() {
    set({ recentFiles: [] });
    await safely(async () => getDb()?.recentFiles.clear());
  },
  async clearRecentSearches() {
    set({ recentSearches: [] });
    await safely(async () => getDb()?.recentSearches.clear());
  },
  async clearAll() {
    set({ favorites: [], recentTools: [], recentSearches: [], recentFiles: [] });
    await safely(async () => {
      const db = getDb();
      if (!db) return;
      await Promise.all([db.favorites.clear(), db.recentTools.clear(), db.recentSearches.clear(), db.recentFiles.clear()]);
    });
  },
}));
