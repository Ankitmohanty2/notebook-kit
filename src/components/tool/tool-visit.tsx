"use client";

import { useEffect } from "react";
import { useActiveToolStore } from "@/components/layout/sidebar";
import type { CategoryId } from "@/lib/registry/types";
import { useUserStore } from "@/lib/storage/user-store";

/** Records the visit in local history and highlights the tool in the sidebar. */
export function ToolVisit({ slug, category, record }: { slug: string; category: CategoryId; record: boolean }) {
  const hydrated = useUserStore((s) => s.hydrated);
  useEffect(() => {
    useActiveToolStore.setState({ category, slug });
    return () => useActiveToolStore.setState({ category: null, slug: null });
  }, [slug, category]);
  useEffect(() => {
    if (hydrated && record) void useUserStore.getState().recordToolUse(slug);
  }, [hydrated, record, slug]);
  return null;
}
