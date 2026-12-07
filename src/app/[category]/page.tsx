import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CategoryBrowser } from "@/components/discovery/category-browser";
import { CompactToolCard, FeaturedToolCard, ToolCard } from "@/components/discovery/tool-card";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { CATEGORY_ICONS } from "@/components/ui/category-icon";
import { SectionHeading } from "@/components/ui/primitives";
import {
  CATEGORIES,
  featuredTools,
  getCategory,
  implementedCount,
  isCategoryId,
  sortRecommended,
  toolsInCategory,
} from "@/lib/registry";
import { toCard } from "@/lib/registry/card";
import { toSearchable } from "@/lib/search/search";

export function generateStaticParams() {
  return CATEGORIES.map((c) => ({ category: c.id }));
}

export async function generateMetadata({ params }: PageProps<"/[category]">): Promise<Metadata> {
  const { category } = await params;
  if (!isCategoryId(category)) return {};
  const c = getCategory(category);
  const count = toolsInCategory(category).length;
  return {
    title: `${c.title}: ${count} free tools, no upload`,
    description: `${c.description} ${count} ${c.label.toLowerCase()} tools that run in your browser.`,
    alternates: { canonical: `/${c.id}/` },
  };
}

export default function CategoryPage({ params }: PageProps<"/[category]">) {
  return (
    <Suspense fallback={<PageSkeleton variant="category" />}>
      <CategoryPageBody params={params} />
    </Suspense>
  );
}

async function CategoryPageBody({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  if (!isCategoryId(category)) notFound();
  const c = getCategory(category);
  const tools = toolsInCategory(category);
  const featured = featuredTools(category, 3);
  const popular = sortRecommended(tools, category)
    .filter((t) => !featured.includes(t))
    .slice(0, 8);
  const working = implementedCount(category);
  const Icon = CATEGORY_ICONS[category];
  const ordered = sortRecommended(tools, category);
  const browserTools = ordered.map((t) => toSearchable(t, c.label));
  const cards = Object.fromEntries(ordered.map((t) => [t.slug, <ToolCard key={t.slug} tool={toCard(t)} listedIn={category} />]));

  return (
    <>
      <PageHeader>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 font-mono text-[11px] font-bold tracking-[0.06em] uppercase">
          <Link href="/" className="flex items-center gap-1.5 hover:underline">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> Home
          </Link>
          <span className="h-4 w-0.5 bg-ink" aria-hidden="true" />
          <span aria-current="page" className="truncate">
            {String(c.index).padStart(2, "0")} / {CATEGORIES.length} · {c.label}
          </span>
        </nav>
      </PageHeader>
      <PageScroll>
        <section data-cat={c.id} className="card card-accent relative overflow-hidden p-6 sm:p-8">
          <Icon className="pointer-events-none absolute -right-6 -bottom-8 size-56 opacity-[0.13]" strokeWidth={1.5} aria-hidden="true" />
          <p className="flex items-center gap-2">
            <span className="rounded-[3px] border-2 border-[#111] bg-[#fffdf8] px-1 font-mono text-[10px] font-black">
              {String(c.index).padStart(2, "0")}
            </span>
            <span className="label">Category</span>
          </p>
          <h1 className="display mt-3 text-[44px] sm:text-[64px]">{c.title}</h1>
          <p className="mt-3 max-w-xl text-[15.5px] font-semibold text-[#26241f]">{c.description}</p>
          <p className="mt-5 flex flex-wrap items-center gap-3">
            <span className="rounded-[5px] border-2 border-[#111] bg-[#111] px-2 py-1 font-mono text-[11px] font-bold text-[#fffdf8] uppercase">
              {tools.length} tools
            </span>
            <span className="rounded-[5px] border-2 border-[#111] bg-[#fffdf8] px-2 py-1 font-mono text-[11px] font-bold uppercase">
              {working} working now
            </span>
            <span className="local-note text-[10px]">Everything runs locally</span>
          </p>
        </section>

        {featured.length ? (
          <section aria-labelledby="featured-h" className="mt-12">
            <SectionHeading id="featured-h">Featured</SectionHeading>
            <ul className="grid gap-3 md:grid-cols-3">
              {featured.map((t) => (
                <li key={t.slug}>
                  <FeaturedToolCard tool={toCard(t)} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}

        <section aria-labelledby="popular-h" className="mt-12">
          <SectionHeading id="popular-h">Start here</SectionHeading>
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popular.map((t) => (
              <li key={t.slug} className="flex">
                <CompactToolCard tool={toCard(t)} />
              </li>
            ))}
          </ul>
        </section>

        <CategoryBrowser categoryLabel={c.label} tools={browserTools} cards={cards} />

        <nav aria-label="Other categories" className="mt-14">
          <p className="label mb-3">Other categories</p>
          <ul className="flex flex-wrap gap-2">
            {CATEGORIES.filter((o) => o.id !== c.id).map((o) => (
              <li key={o.id} data-cat={o.id}>
                <Link href={`/${o.id}/`} className="chip">
                  <span className="size-2.5 rounded-[2px] border-[1.5px] border-ink bg-cat" aria-hidden="true" />
                  {o.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </PageScroll>
    </>
  );
}
