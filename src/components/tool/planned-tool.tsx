import { Clock } from "lucide-react";
import Link from "next/link";
import { CompactToolCard } from "@/components/discovery/tool-card";
import { ToolIcon } from "@/components/ui/tool-icon";
import { getCategory } from "@/lib/registry";
import { toCard } from "@/lib/registry/card";
import type { ToolDefinition } from "@/lib/registry/types";

/** Shown instead of a workspace for catalogued tools that are not built yet. */
export function PlannedTool({ tool, alternatives }: { tool: ToolDefinition; alternatives: ToolDefinition[] }) {
  const category = getCategory(tool.category);
  return (
    <div className="border-b-2 border-ink px-4 py-10 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl">
        <div data-cat={tool.category} className="dropzone stripes items-start gap-4 p-6 text-left sm:p-8">
          <span className="flex items-center gap-3">
            <ToolIcon icon={tool.icon} category={tool.category} size="lg" />
            <span className="flex items-center gap-1.5 rounded-[5px] border-2 border-dashed border-ink-3 px-2 py-0.5 font-mono text-[11px] font-bold text-ink-2 uppercase">
              <Clock className="size-3.5" aria-hidden="true" /> Planned
            </span>
          </span>
          <h2 className="headline text-[26px] sm:text-[30px]">{tool.name} isn’t available yet</h2>
          <p className="text-[14px] text-ink-2">
            It’s in the {category.label} catalogue and will run entirely in your browser when it’s ready. Until then,
            nothing on this page processes files.
          </p>
          <Link href={`/${category.id}/`} className="text-[13px] font-bold underline">
            Browse working {category.label} tools
          </Link>
        </div>
        {alternatives.length ? (
          <div className="mt-8">
            <p className="label mb-3">Working tools you can use now</p>
            <ul className="grid gap-3 sm:grid-cols-2">
              {alternatives.map((t) => (
                <li key={t.slug} className="flex">
                  <CompactToolCard tool={toCard(t)} />
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
    </div>
  );
}
