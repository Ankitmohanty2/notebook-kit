"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { useUserStore } from "@/lib/storage/user-store";

type Target = "tools" | "files" | "favorites";

const LABELS: Record<Target, string> = {
  tools: "Clear tool history",
  files: "Clear file history",
  favorites: "Remove all favorites",
};

/** A clear button that only renders when there is something to clear. */
export function ClearHistoryButton({ target }: { target: Target }) {
  const count = useUserStore((s) =>
    target === "tools" ? s.recentTools.length : target === "files" ? s.recentFiles.length : s.favorites.length,
  );
  if (count === 0) return null;
  const run = async () => {
    const store = useUserStore.getState();
    if (target === "tools") await store.clearRecentTools();
    else if (target === "files") await store.clearRecentFiles();
    else for (const slug of store.favorites) await store.toggleFavorite(slug);
    toast.success(target === "favorites" ? "Favorites removed" : "History cleared");
  };
  return (
    <Button variant="ghost" size="sm" onClick={run}>
      <Trash2 className="size-3.5" aria-hidden="true" />
      {LABELS[target]}
    </Button>
  );
}
