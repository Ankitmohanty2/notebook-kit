"use client";

import { Clock, CornerDownLeft, Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { ToolIcon } from "@/components/ui/tool-icon";
import { Kbd } from "@/components/ui/primitives";
import { SEARCH_INDEX } from "@/lib/search/index-data";
import { highlight, searchTools, type SearchableTool } from "@/lib/search/search";
import { useUserStore } from "@/lib/storage/user-store";
import { cn } from "@/lib/utils";

const POPULAR = [
  "image-compress", "pdf-merge", "json-formatter", "password-generator",
  "word-counter", "qr-generator", "unit-converter", "base64",
];

const BY_SLUG = new Map(SEARCH_INDEX.map((t) => [t.slug, t]));

interface Group {
  label: string;
  items: SearchableTool[];
}

export default function PaletteBody({ initialQuery, onClose }: { initialQuery: string; onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [active, setActive] = useState(0);
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const recentSearches = useUserStore((s) => s.recentSearches);
  const recentTools = useUserStore((s) => s.recentTools);
  const recordSearch = useUserStore((s) => s.recordSearch);
  const clearRecentSearches = useUserStore((s) => s.clearRecentSearches);

  const groups: Group[] = useMemo(() => {
    if (query.trim()) {
      return [{ label: "Tools", items: searchTools(SEARCH_INDEX, query, 60).map((r) => r.tool) }];
    }
    const recent = recentTools.map((r) => BY_SLUG.get(r.slug)).filter((t): t is SearchableTool => !!t).slice(0, 5);
    const popular = POPULAR.map((s) => BY_SLUG.get(s)).filter((t): t is SearchableTool => !!t);
    return [
      ...(recent.length ? [{ label: "Recently used", items: recent }] : []),
      { label: "Popular", items: popular.filter((t) => !recent.includes(t)) },
    ];
  }, [query, recentTools]);

  const flat = groups.flatMap((g) => g.items);
  const activeIndex = Math.min(active, Math.max(0, flat.length - 1));

  const go = (tool: SearchableTool) => {
    if (query.trim()) void recordSearch(query);
    onClose();
    router.push(`/tools/${tool.slug}/`);
  };

  const move = (delta: number) => {
    if (!flat.length) return;
    const next = (activeIndex + delta + flat.length) % flat.length;
    setActive(next);
    listRef.current?.querySelector(`[data-index="${next}"]`)?.scrollIntoView({ block: "nearest" });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const tool = flat[activeIndex];
      if (tool) go(tool);
    }
  };

  let index = -1;
  return (
    <>
      <div className="flex h-14 shrink-0 items-center gap-3 border-b-2 border-ink px-4">
        <Search className="size-4 shrink-0 text-ink-2" aria-hidden="true" />
        <input
          autoFocus
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={flat.length ? `${listId}-${activeIndex}` : undefined}
          aria-label="Search tools"
          placeholder={`Search ${SEARCH_INDEX.length} tools, formats or categories`}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] font-semibold outline-none placeholder:font-normal placeholder:text-ink-4"
        />
        {query ? (
          <button type="button" aria-label="Clear search" onClick={() => setQuery("")} className="text-ink-3 hover:text-ink">
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
        <Kbd>Esc</Kbd>
      </div>

      {!query.trim() && recentSearches.length ? (
        <div className="flex flex-wrap items-center gap-1.5 border-b-2 border-line-soft px-4 py-2.5">
          <span className="label me-1 text-[10px]">Recent searches</span>
          {recentSearches.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => setQuery(q)}
              className="inline-flex items-center gap-1 rounded-[4px] border-[1.5px] border-ink px-1.5 py-0.5 text-[12px] font-semibold hover:bg-hover"
            >
              <Clock className="size-3" aria-hidden="true" />
              {q}
            </button>
          ))}
          <button
            type="button"
            onClick={() => void clearRecentSearches()}
            className="ms-auto text-[11.5px] font-semibold text-ink-3 underline hover:text-ink"
          >
            Clear
          </button>
        </div>
      ) : null}

      <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto p-2">
        {flat.length === 0 ? (
          <div className="px-3 py-10 text-center">
            <p className="text-[15px] font-black uppercase">No tools match “{query}”</p>
            <p className="mt-1 text-[13px] text-ink-2">Try a format such as “pdf” or “csv”, or a task like “compress”.</p>
          </div>
        ) : (
          <ul ref={listRef} id={listId} role="listbox" aria-label="Results">
            {groups.map((g) => (
              <li key={g.label} role="presentation">
                <p className="label px-2 pt-2 pb-1.5 text-[10px]" role="presentation">
                  {g.label}
                </p>
                <ul role="presentation">
                  {g.items.map((tool) => {
                    index += 1;
                    const i = index;
                    const on = i === activeIndex;
                    return (
                      <li
                        key={`${g.label}-${tool.slug}`}
                        id={`${listId}-${i}`}
                        data-index={i}
                        role="option"
                        aria-selected={on}
                        onMouseMove={() => setActive(i)}
                        onClick={() => go(tool)}
                        className={cn(
                          "flex cursor-pointer items-center gap-3 rounded-[6px] border-2 border-transparent px-2 py-1.5",
                          on && "border-ink bg-yellow text-[#111]",
                        )}
                      >
                        <ToolIcon icon={tool.icon} category={tool.category} size="md" />
                        <span className="min-w-0 flex-1">
                          <span className="flex items-baseline gap-2">
                            <span className="truncate text-[13.5px] font-extrabold">
                              <Highlighted text={tool.name} query={query} />
                            </span>
                            {!tool.implemented ? (
                              <span className="shrink-0 font-mono text-[9.5px] font-bold uppercase opacity-60">Planned</span>
                            ) : null}
                          </span>
                          <span className={cn("block truncate text-[12px]", on ? "text-[#26241f]" : "text-ink-2")}>
                            <Highlighted text={tool.description} query={query} />
                          </span>
                        </span>
                        {on ? <CornerDownLeft className="size-4 shrink-0" aria-hidden="true" /> : null}
                      </li>
                    );
                  })}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex h-10 shrink-0 items-center gap-3 border-t-2 border-ink px-4 text-[11.5px] font-semibold">
        <span className="flex items-center gap-1">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> navigate
        </span>
        <span className="flex items-center gap-1">
          <Kbd>Enter</Kbd> open
        </span>
        <span className="local-note ms-auto text-[10px]">{SEARCH_INDEX.length} tools · runs locally</span>
      </div>
    </>
  );
}

function Highlighted({ text, query }: { text: string; query: string }) {
  if (!query.trim()) return <>{text}</>;
  return (
    <>
      {highlight(text, query).map((p, i) =>
        p.match ? (
          <mark key={i} className="rounded-[2px] bg-[rgb(var(--ink-rgb)/0.14)] text-inherit underline decoration-2 underline-offset-2">
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        ),
      )}
    </>
  );
}
