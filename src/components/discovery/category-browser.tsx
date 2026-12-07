"use client";

import { Search } from "lucide-react";
import { type ReactNode, useMemo, useState } from "react";
import { EmptyState } from "@/components/ui/primitives";
import type { InputKind } from "@/lib/registry/types";
import { searchTools, tokenize, type SearchableTool } from "@/lib/search/search";
import { useUserStore } from "@/lib/storage/user-store";
import { formatLabel } from "./format-label";

type Sort = "recommended" | "recent" | "az";

const SORTS: { id: Sort; label: string }[] = [
  { id: "recommended", label: "Recommended" },
  { id: "recent", label: "Recently used" },
  { id: "az", label: "A–Z" },
];

interface Props {
  categoryLabel: string;
  tools: SearchableTool[];
  /** Server-rendered cards keyed by slug, so icon data stays out of the client bundle. */
  cards: Record<string, ReactNode>;
}

export function CategoryBrowser({ categoryLabel, tools, cards }: Props) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Sort>("recommended");
  const [format, setFormat] = useState<InputKind | "all">("all");
  const [workingOnly, setWorkingOnly] = useState(false);
  const recent = useUserStore((s) => s.recentTools);

  const formats = useMemo(() => {
    const counts = new Map<InputKind, number>();
    for (const t of tools) for (const a of t.accepts) counts.set(a, (counts.get(a) ?? 0) + 1);
    return [...counts.entries()].sort((a, b) => b[1] - a[1]);
  }, [tools]);

  const workingCount = tools.filter((t) => t.implemented).length;

  const visible = useMemo(() => {
    let list = tools.filter((t) => (format === "all" || t.accepts.includes(format)) && (!workingOnly || t.implemented));
    if (tokenize(query).length) {
      const ranked = searchTools(list, query, list.length);
      const order = new Map(ranked.map((r, i) => [r.tool.slug, i]));
      list = list.filter((t) => order.has(t.slug)).sort((a, b) => order.get(a.slug)! - order.get(b.slug)!);
      return list;
    }
    if (sort === "az") return [...list].sort((a, b) => a.name.localeCompare(b.name));
    if (sort === "recent") {
      const rank = new Map(recent.map((r, i) => [r.slug, i]));
      return [...list].sort((a, b) => (rank.get(a.slug) ?? 1e9) - (rank.get(b.slug) ?? 1e9));
    }
    return list;
  }, [tools, format, workingOnly, query, sort, recent]);

  return (
    <section aria-labelledby="all-h" className="mt-14">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <h2 id="all-h" className="text-[24px] leading-none font-black tracking-[-0.03em] uppercase">
          All {categoryLabel} tools
        </h2>
        <span className="mb-1 hidden h-0.5 flex-1 bg-ink sm:block" aria-hidden="true" />
        <label className="field flex h-9 items-center gap-2 px-2.5 sm:w-64">
          <Search className="size-4 shrink-0 text-ink-3" aria-hidden="true" />
          <span className="sr-only">Filter {categoryLabel} tools</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Filter ${tools.length} tools`}
            className="h-full min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-ink-4"
          />
        </label>
      </div>

      <div className="mb-2 flex flex-wrap items-center gap-2" role="group" aria-label="Sort tools">
        <span className="label me-1 text-[10px]">Sort</span>
        {SORTS.map((s) => (
          <button key={s.id} type="button" aria-pressed={sort === s.id} onClick={() => setSort(s.id)} className="chip">
            {s.label}
          </button>
        ))}
      </div>
      <div className="mb-5 flex flex-wrap items-center gap-2" role="group" aria-label="Filter by input">
        <button type="button" aria-pressed={format === "all" && !workingOnly} onClick={() => { setFormat("all"); setWorkingOnly(false); }} className="chip">
          All
        </button>
        <button type="button" aria-pressed={workingOnly} onClick={() => setWorkingOnly((v) => !v)} className="chip">
          Working now <span className="font-mono text-[10px] opacity-70">{workingCount}</span>
        </button>
        {formats.map(([kind, count]) => (
          <button
            key={kind}
            type="button"
            aria-pressed={format === kind}
            onClick={() => setFormat(format === kind ? "all" : kind)}
            className="chip"
          >
            Works with {formatLabel([kind])} <span className="font-mono text-[10px] opacity-70">{count}</span>
          </button>
        ))}
      </div>

      <p className="sr-only" role="status">
        {visible.length} tools shown
      </p>
      {visible.length === 0 ? (
        <EmptyState title="No tools match">Try a different word, or clear the filters.</EmptyState>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((t) => (
            <li key={t.slug} className="flex">
              {cards[t.slug]}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
