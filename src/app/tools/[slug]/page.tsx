import { Cpu, Link2, Wifi } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageSkeleton } from "@/components/layout/page-skeleton";
import { CompactToolCard } from "@/components/discovery/tool-card";
import { formatLabel } from "@/components/discovery/format-label";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { FavoriteButton } from "@/components/tool/favorite-button";
import { PlannedTool } from "@/components/tool/planned-tool";
import { ToolGuide } from "@/components/tool/tool-guide";
import { ToolHost } from "@/components/tool/tool-host";
import { ToolVisit } from "@/components/tool/tool-visit";
import { SectionHeading } from "@/components/ui/primitives";
import { ToolIcon } from "@/components/ui/tool-icon";
import { SITE } from "@/config/site";
import { getCategory, getTool, relatedTools, TOOLS } from "@/lib/registry";
import { toolSeoTitle } from "@/lib/registry/tool-seo";
import { toCard } from "@/lib/registry/card";

export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  const planned = tool.status !== "implemented";
  return {
    title: planned ? `${tool.name} (planned)` : toolSeoTitle(tool),
    description: tool.description,
    alternates: { canonical: `/tools/${tool.slug}/` },
    robots: planned ? { index: false, follow: true } : undefined,
    openGraph: { title: `${tool.name} · ${SITE.name}`, description: tool.description, url: `/tools/${tool.slug}/` },
  };
}

const PROCESSING_TEXT = {
  main: "Runs in this tab with JavaScript. Nothing is uploaded.",
  worker: "Runs in a background thread (Web Worker) in this browser, so the page stays responsive. Nothing is uploaded.",
  server: "This tool sends data over the network. It says exactly what before you run it.",
} as const;

export default function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  return (
    <Suspense fallback={<PageSkeleton variant="tool" />}>
      <ToolPageBody params={params} />
    </Suspense>
  );
}

async function ToolPageBody({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();
  const category = getCategory(tool.category);
  const implemented = tool.status === "implemented";
  const related = relatedTools(tool, 8);
  const formats = formatLabel(tool.accepts);

  return (
    <>
      <PageHeader privacy={tool.privacy}>
        <ToolIcon icon={tool.icon} category={tool.category} size="md" />
        <div className="min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1 font-mono text-[9.5px] font-bold tracking-[0.08em] text-ink-3 uppercase">
            <Link href="/" className="hidden hover:text-ink sm:inline">
              Home
            </Link>
            <span aria-hidden="true" className="hidden sm:inline">
              /
            </span>
            <Link href={`/${category.id}/`} className="hover:text-ink">
              {category.label}
            </Link>
          </nav>
          <h1 className="truncate text-[15px] leading-tight font-black tracking-[-0.02em] uppercase sm:text-[17px]">{tool.name}</h1>
        </div>
        <FavoriteButton slug={tool.slug} name={tool.name} />
        {related.length ? (
          <a href="#related" className="hidden items-center gap-1.5 rounded-[5px] px-2 py-1 font-mono text-[10px] font-bold tracking-[0.08em] uppercase hover:bg-hover sm:flex">
            <Link2 className="size-3.5" aria-hidden="true" /> Related
          </a>
        ) : null}
      </PageHeader>
      <PageScroll contained={false}>
        <ToolVisit slug={tool.slug} category={tool.category} record={implemented} />
        {implemented ? (
          <ToolHost slug={tool.slug} />
        ) : (
          <PlannedTool tool={tool} alternatives={related.filter((t) => t.status === "implemented").slice(0, 4)} />
        )}

        <ToolGuide tool={tool} category={category} />

        <div className="mx-auto grid w-full max-w-[1180px] gap-10 px-4 py-10 sm:px-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-8">
          <section aria-labelledby="about-h">
            <SectionHeading id="about-h">About this tool</SectionHeading>
            <p className="text-[15px] text-ink-2">{tool.description}</p>
            <p className="mt-3 text-[13px] text-ink-3">
              Step-by-step instructions, keywords and FAQs for {tool.name} are in the guide section above the details panel.
            </p>
          </section>
          <section aria-labelledby="facts-h" className="card-flat h-fit p-5">
            <h2 id="facts-h" className="label mb-3">
              Details
            </h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-[13px]">
              <dt className="font-bold">Status</dt>
              <dd>{implemented ? "Working" : "Planned. Not available yet"}</dd>
              <dt className="font-bold">Category</dt>
              <dd>
                <Link href={`/${category.id}/`} className="underline">
                  {category.label}
                </Link>
              </dd>
              {formats ? (
                <>
                  <dt className="font-bold">Works with</dt>
                  <dd>{tool.accepts.length > 2 ? tool.accepts.join(", ").toUpperCase() : formats}</dd>
                </>
              ) : null}
              {implemented ? (
                <>
                  <dt className="font-bold">Privacy</dt>
                  <dd className="flex gap-2">
                    {tool.privacy === "local" ? (
                      <Cpu className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Wifi className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                    )}
                    {PROCESSING_TEXT[tool.processing]}
                  </dd>
                </>
              ) : null}
            </dl>
          </section>
        </div>

        {related.length ? (
          <section id="related" aria-labelledby="related-h" className="mx-auto w-full max-w-[1180px] scroll-mt-4 px-4 pb-6 sm:px-6 lg:px-8">
            <SectionHeading id="related-h">Related tools</SectionHeading>
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((t) => (
                <li key={t.slug} className="flex">
                  <CompactToolCard tool={toCard(t)} />
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </PageScroll>
    </>
  );
}
