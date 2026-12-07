"use client";

import { Star } from "lucide-react";
import Link from "next/link";
import { CompactToolCard, type CardTool } from "@/components/discovery/tool-card";
import { EmptyState, Skeleton } from "@/components/ui/primitives";
import { ToolIcon } from "@/components/ui/tool-icon";
import type { SearchableTool } from "@/lib/search/search";
import { useUserStore } from "@/lib/storage/user-store";
import { useNow } from "@/lib/use-now";
import { cn, formatBytes } from "@/lib/utils";
import { useToolIndex } from "./use-tool-index";

const toCard = (t: SearchableTool): CardTool => ({
  slug: t.slug,
  name: t.name,
  description: t.description,
  category: t.category,
  icon: t.icon,
  accepts: t.accepts,
  implemented: t.implemented,
});

function useResolved(slugs: string[]) {
  const index = useToolIndex();
  const hydrated = useUserStore((s) => s.hydrated);
  const ready = hydrated && index !== null;
  const tools = ready ? slugs.map((s) => index.get(s)).filter((t): t is SearchableTool => !!t) : [];
  return { ready, tools };
}

function relativeTime(ts: number, now: number): string {
  const s = Math.round((now - ts) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

/** Chip row of the last tools opened, as on the reference dashboard. */
export function RecentlyUsedChips({ limit = 6 }: { limit?: number }) {
  const recent = useUserStore((s) => s.recentTools);
  const { ready, tools } = useResolved(recent.slice(0, limit).map((r) => r.slug));
  const now = useNow();
  if (!ready || tools.length === 0) return null;
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2">
      <span className="label me-1 text-[10px]">Recently used</span>
      {tools.map((t) => {
        const usedAt = recent.find((r) => r.slug === t.slug)?.usedAt ?? now;
        return (
          <Link
            key={t.slug}
            href={`/tools/${t.slug}/`}
            className="relative flex h-8 items-center gap-1.5 rounded-[6px] border-2 border-ink bg-surface ps-1 pe-2.5 text-[12px] font-bold shadow-hard-sm hover:bg-hover"
          >
            <ToolIcon icon={t.icon} category={t.category} size="sm" className="size-5" />
            {t.name}
            <span className="absolute -top-3.5 right-1 font-mono text-[9px] text-ink-3">{relativeTime(usedAt, now)}</span>
          </Link>
        );
      })}
    </div>
  );
}

export function RecentFilesPanel({ limit = 5 }: { limit?: number }) {
  const files = useUserStore((s) => s.recentFiles);
  const hydrated = useUserStore((s) => s.hydrated);
  if (!hydrated) return <Skeleton className="h-[112px]" />;
  if (files.length === 0) {
    return (
      <EmptyState title="Nothing here yet">
        Files you open show up here so you can find them again. Only the name, size and type are kept, in this browser.
      </EmptyState>
    );
  }
  return (
    <ul className="card-flat divide-y-2 divide-line-soft">
      {files.slice(0, limit).map((f) => (
        <li key={f.id} className="flex items-center gap-3 px-3 py-2 text-[13px]">
          <span className="min-w-0 flex-1 truncate font-bold">{f.name}</span>
          <span className="font-mono text-[11px] text-ink-3">
            {f.kind.toUpperCase()} · {formatBytes(f.size)}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function FavoritesPanel({ columns = 1, emptyClassName }: { columns?: 1 | 2 | 3 | 4; emptyClassName?: string }) {
  const favorites = useUserStore((s) => s.favorites);
  const { ready, tools } = useResolved(favorites);
  if (!ready) return <Skeleton className="h-[112px]" />;
  if (tools.length === 0) {
    return (
      <div className={cn("card flex flex-col gap-2 p-5", emptyClassName)}>
        <Star className="size-5" aria-hidden="true" />
        <p className="text-[15px] font-black uppercase">Pin your favorites</p>
        <p className="text-[13px] text-ink-2">Tap the star on any tool to keep it here. Favorites are stored in this browser.</p>
      </div>
    );
  }
  return (
    <ul
      className={cn(
        "grid gap-3",
        columns === 2 && "sm:grid-cols-2",
        columns === 3 && "sm:grid-cols-2 lg:grid-cols-3",
        columns === 4 && "sm:grid-cols-2 lg:grid-cols-4",
      )}
    >
      {tools.map((t) => (
        <li key={t.slug} className="flex">
          <CompactToolCard tool={toCard(t)} />
        </li>
      ))}
    </ul>
  );
}

export function RecentToolsGrid() {
  const recent = useUserStore((s) => s.recentTools);
  const { ready, tools } = useResolved(recent.map((r) => r.slug));
  if (!ready) return <Skeleton className="h-[160px]" />;
  if (tools.length === 0) {
    return <EmptyState title="No tools opened yet">Tools you open appear here, most recent first. History stays in this browser.</EmptyState>;
  }
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {tools.map((t) => (
        <li key={t.slug} className="flex">
          <CompactToolCard tool={toCard(t)} />
        </li>
      ))}
    </ul>
  );
}
