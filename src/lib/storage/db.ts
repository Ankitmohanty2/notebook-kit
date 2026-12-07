import Dexie, { type EntityTable } from "dexie";

export interface FavoriteRow {
  slug: string;
  addedAt: number;
}

export interface RecentToolRow {
  slug: string;
  usedAt: number;
}

export interface RecentSearchRow {
  query: string;
  at: number;
}

/** Only file metadata is stored; never file contents. */
export interface RecentFileRow {
  id: string;
  name: string;
  size: number;
  kind: string;
  mime: string;
  toolSlug: string | null;
  openedAt: number;
}

export class NotebookKitDB extends Dexie {
  favorites!: EntityTable<FavoriteRow, "slug">;
  recentTools!: EntityTable<RecentToolRow, "slug">;
  recentSearches!: EntityTable<RecentSearchRow, "query">;
  recentFiles!: EntityTable<RecentFileRow, "id">;

  constructor() {
    super("notebook-kit");
    this.version(1).stores({
      favorites: "slug, addedAt",
      recentTools: "slug, usedAt",
      recentSearches: "query, at",
      recentFiles: "id, openedAt",
    });
  }
}

let instance: NotebookKitDB | null = null;

/** Returns the database, or null where IndexedDB is unavailable (SSR, some private modes). */
export function getDb(): NotebookKitDB | null {
  if (typeof indexedDB === "undefined") return null;
  instance ??= new NotebookKitDB();
  return instance;
}

export const LIMITS = {
  recentTools: 24,
  recentSearches: 8,
  recentFiles: 24,
} as const;
