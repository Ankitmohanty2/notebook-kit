"use client";

import { useEffect, useState } from "react";
import type { SearchableTool } from "@/lib/search/search";

let cache: Map<string, SearchableTool> | null = null;

/** Lazily loads the tool index for client-side lookups by slug. Returns null until loaded. */
export function useToolIndex(): Map<string, SearchableTool> | null {
  const [index, setIndex] = useState(cache);
  useEffect(() => {
    if (cache) return;
    let alive = true;
    void import("@/lib/search/index-data").then(({ SEARCH_INDEX }) => {
      cache = new Map(SEARCH_INDEX.map((t) => [t.slug, t]));
      if (alive) setIndex(cache);
    });
    return () => {
      alive = false;
    };
  }, []);
  return index;
}
