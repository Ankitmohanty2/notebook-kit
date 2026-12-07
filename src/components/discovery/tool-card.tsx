import { ArrowRight, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { FormatTag } from "@/components/ui/primitives";
import { ToolIcon } from "@/components/ui/tool-icon";
import { getCategory } from "@/lib/registry/categories";
import type { CategoryId, InputKind } from "@/lib/registry/types";
import { cn } from "@/lib/utils";
import { formatLabel } from "./format-label";

/** The subset of a tool definition cards need; keeps client payloads small. */
export interface CardTool {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  icon: string;
  accepts: readonly InputKind[];
  implemented: boolean;
}

export { formatLabel };

const href = (slug: string) => `/tools/${slug}/`;

function PlannedTag() {
  return (
    <span className="rounded-[3px] border-[1.5px] border-dashed border-ink-3 px-1 font-mono text-[9.5px] leading-4 font-bold text-ink-3 uppercase">
      Planned
    </span>
  );
}

/** Standard grid card (category "All tools" grid). */
export function ToolCard({ tool, listedIn }: { tool: CardTool; listedIn?: CategoryId }) {
  const crossListed = listedIn && listedIn !== tool.category;
  const formats = formatLabel(tool.accepts);
  return (
    <Link
      href={href(tool.slug)}
      data-cat={tool.category}
      data-tool={tool.slug}
      className={cn("card press group flex min-h-[148px] w-full min-w-0 flex-col gap-3 p-4", !tool.implemented && "bg-paper-2")}
    >
      <div className="flex items-start justify-between gap-2">
        <ToolIcon icon={tool.icon} category={tool.category} size="lg" />
        <span className="flex items-center gap-1.5">
          {!tool.implemented ? <PlannedTag /> : null}
          {formats ? <FormatTag>{formats}</FormatTag> : null}
          {crossListed ? <ArrowUpRight className="size-4" aria-label={`From ${getCategory(tool.category).label}`} /> : null}
        </span>
      </div>
      <div className="mt-auto">
        <h3 className="text-[16px] leading-[1.1] font-black tracking-[-0.02em] uppercase">{tool.name}</h3>
        <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-ink-2">{tool.description}</p>
      </div>
    </Link>
  );
}

/** Compact card: popular strips, related tools, recent/favourites. */
export function CompactToolCard({ tool, className }: { tool: CardTool; className?: string }) {
  return (
    <Link
      href={href(tool.slug)}
      data-cat={tool.category}
      data-tool={tool.slug}
      className={cn("card press group flex min-h-[64px] w-full min-w-0 items-center gap-2.5 p-2.5 pe-3 shadow-hard-sm", className)}
    >
      <ToolIcon icon={tool.icon} category={tool.category} size="md" />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className="block truncate text-[13.5px] leading-tight font-extrabold tracking-[-0.01em]">{tool.name}</span>
          {!tool.implemented ? <PlannedTag /> : null}
        </span>
        <span className="mt-0.5 line-clamp-2 block text-[12px] leading-snug text-ink-2">{tool.description}</span>
      </span>
    </Link>
  );
}

/** Quick action button: icon and label on one line. */
export function QuickActionCard({ tool }: { tool: CardTool }) {
  return (
    <Link
      href={href(tool.slug)}
      data-cat={tool.category}
      className="card press flex h-[46px] min-w-0 items-center gap-2.5 px-2.5 shadow-hard-sm"
    >
      <ToolIcon icon={tool.icon} category={tool.category} size="sm" />
      <span className="line-clamp-2 text-[12.5px] leading-tight font-extrabold">{tool.name}</span>
    </Link>
  );
}

/** Numbered row for the "Most used" list. */
export function RankedToolRow({ tool, rank }: { tool: CardTool; rank: number }) {
  return (
    <Link
      href={href(tool.slug)}
      data-cat={tool.category}
      className="group flex items-center gap-3 border-b-2 border-line-soft px-1 py-2 hover:bg-hover"
    >
      <span className="w-6 font-mono text-[13px] font-bold text-ink-3">{String(rank).padStart(2, "0")}</span>
      <ToolIcon icon={tool.icon} category={tool.category} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[13px] font-extrabold">{tool.name}</span>
        <span className="block text-[11.5px] text-ink-3">{getCategory(tool.category).label}</span>
      </span>
    </Link>
  );
}

/** Large featured card with a striped preview area. */
export function FeaturedToolCard({ tool, large = false }: { tool: CardTool; large?: boolean }) {
  return (
    <Link
      href={href(tool.slug)}
      data-cat={tool.category}
      data-tool={tool.slug}
      className="card press group flex h-full min-w-0 flex-col overflow-hidden"
    >
      <div className="flex items-center justify-between border-b-2 border-ink px-3 py-1.5">
        <span className="label text-[10px]">{getCategory(tool.category).label}</span>
        <span className="label text-[10px]">{tool.implemented ? "Featured" : "Planned"}</span>
      </div>
      <div
        className={cn(
          "stripes grid place-items-center border-b-2 border-ink bg-[color-mix(in_srgb,var(--cat)_22%,var(--surface))]",
          large ? "min-h-[220px] flex-1" : "h-[112px]",
        )}
      >
        <span className="rotate-[-4deg] rounded-[8px] shadow-hard">
          <ToolIcon icon={tool.icon} category={tool.category} size="xl" />
        </span>
      </div>
      <div className="flex flex-col gap-1 p-3.5">
        <span className="flex items-center gap-2">
          <ToolIcon icon={tool.icon} category={tool.category} size="sm" />
          <h3 className="text-[17px] leading-[1.05] font-black tracking-[-0.02em] uppercase">{tool.name}</h3>
        </span>
        <p className="line-clamp-2 text-[13px] leading-snug text-ink-2">{tool.description}</p>
        <span className="mt-1 flex items-center justify-end gap-1 font-mono text-[10.5px] font-bold tracking-[0.08em] uppercase">
          Open <ArrowRight className="size-3.5" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
