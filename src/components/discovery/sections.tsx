import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { CategoryIcon } from "@/components/ui/category-icon";
import { SectionHeading } from "@/components/ui/primitives";
import { CATEGORIES, featuredTools, getTool, sortRecommended, toolsInCategory } from "@/lib/registry";
import { toCard } from "@/lib/registry/card";
import type { CategoryDefinition, ToolDefinition } from "@/lib/registry/types";
import { FeaturedToolCard, QuickActionCard, RankedToolRow, ToolCard } from "./tool-card";

/** Resolves slugs to tools, placing implemented ones first, and fills up to `n`. */
export function pickTools(slugs: readonly string[], n: number): ToolDefinition[] {
  const tools = slugs.map((s) => getTool(s)).filter((t): t is ToolDefinition => !!t);
  return [...tools.filter((t) => t.status === "implemented"), ...tools.filter((t) => t.status !== "implemented")].slice(0, n);
}

export function QuickActions({ slugs }: { slugs: readonly string[] }) {
  return (
    <section aria-labelledby="quick-h" className="mt-12">
      <SectionHeading id="quick-h">Quick actions</SectionHeading>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {pickTools(slugs, 12).map((t) => (
          <li key={t.slug}>
            <QuickActionCard tool={toCard(t)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function MostUsed({ slugs }: { slugs: readonly string[] }) {
  const tools = pickTools(slugs, 16);
  return (
    <section aria-labelledby="most-h" className="mt-16 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
      <div>
        <p className="label">Curated</p>
        <h2 id="most-h" className="display mt-2 text-[44px]">
          Most used
        </h2>
        <p className="mt-3 max-w-xs text-[13px] text-ink-2">
          The tools people reach for every day. Hand-picked; Notebook Kit doesn’t track usage.
        </p>
      </div>
      <ol className="card grid gap-x-6 p-3 sm:grid-cols-2">
        {tools.map((t, i) => (
          <li key={t.slug}>
            <RankedToolRow tool={toCard(t)} rank={i + 1} />
          </li>
        ))}
      </ol>
    </section>
  );
}

export function BrowseCategories({ total }: { total: number }) {
  return (
    <section aria-labelledby="browse-h" className="mt-16">
      <SectionHeading id="browse-h">Browse {total} tools</SectionHeading>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {CATEGORIES.map((c) => (
          <li key={c.id}>
            <Link href={`/${c.id}/`} data-cat={c.id} className="card press flex h-[92px] flex-col justify-between p-3">
              <span className="flex items-start justify-between">
                <CategoryIcon category={c.id} size="md" />
                <span className="font-mono text-[17px] font-bold">{toolsInCategory(c.id).length}</span>
              </span>
              <span className="text-[12.5px] font-black tracking-[-0.01em] uppercase">{c.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CategorySection({ category }: { category: CategoryDefinition }) {
  const all = toolsInCategory(category.id);
  const featured = featuredTools(category.id, 3);
  const rest = sortRecommended(all, category.id)
    .filter((t) => !featured.includes(t))
    .slice(0, 8);
  return (
    <section aria-labelledby={`cat-${category.id}`} data-cat={category.id} className="mt-20">
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2">
            <span className="rounded-[3px] border-2 border-ink bg-cat px-1 font-mono text-[10px] font-black text-[#111]">
              {String(category.index).padStart(2, "0")}
            </span>
            <span className="label">{category.label}</span>
          </p>
          <h2 id={`cat-${category.id}`} className="headline mt-2 text-[34px] sm:text-[40px]">
            {category.title}
          </h2>
          <p className="mt-2 text-[13.5px] text-ink-2">{category.description}</p>
        </div>
        <Link
          href={`/${category.id}/`}
          aria-label={`All ${all.length} ${category.label} tools`}
          className="flex shrink-0 items-center gap-3"
        >
          <span className="text-right">
            <span className="block font-mono text-[30px] leading-none font-bold">{all.length}</span>
            <span className="label text-[9.5px]">Tools</span>
          </span>
          <span className="btn size-10 bg-surface px-0 shadow-hard-sm">
            <ArrowRight className="size-4" aria-hidden="true" />
          </span>
        </Link>
      </div>
      {featured.length ? (
        <ul className="mb-3 grid gap-3 md:grid-cols-3">
          {featured.map((t) => (
            <li key={t.slug}>
              <FeaturedToolCard tool={toCard(t)} />
            </li>
          ))}
        </ul>
      ) : null}
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {rest.map((t) => (
          <li key={t.slug} className="flex">
            <ToolCard tool={toCard(t)} listedIn={category.id} />
          </li>
        ))}
      </ul>
    </section>
  );
}
