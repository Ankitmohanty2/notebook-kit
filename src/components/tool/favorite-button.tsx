"use client";

import { Star } from "lucide-react";
import { useUserStore } from "@/lib/storage/user-store";
import { cn } from "@/lib/utils";

export function FavoriteButton({ slug, name }: { slug: string; name: string }) {
  const isFav = useUserStore((s) => s.favorites.includes(slug));
  const hydrated = useUserStore((s) => s.hydrated);
  return (
    <button
      type="button"
      aria-pressed={isFav}
      aria-label={isFav ? `Remove ${name} from favorites` : `Add ${name} to favorites`}
      title={isFav ? "Remove from favorites" : "Add to favorites"}
      disabled={!hydrated}
      onClick={() => void useUserStore.getState().toggleFavorite(slug)}
      className="grid size-8 shrink-0 place-items-center rounded-[6px] hover:bg-hover disabled:opacity-50"
    >
      <Star className={cn("size-[18px]", isFav && "fill-yellow")} aria-hidden="true" />
    </button>
  );
}
