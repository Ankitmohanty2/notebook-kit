import { TOOL_MANIFEST } from "@/tools/manifest";
import { CATALOGUE } from "./catalogue.generated";
import { CATEGORIES } from "./categories";
import type { CatalogueEntry, CategoryId, InputKind, ProcessingMode, ToolDefinition } from "./types";

export { CATEGORIES, getCategory, isCategoryId } from "./categories";
export type * from "./types";

const HEAVY_CATEGORIES: ReadonlySet<CategoryId> = new Set(["images", "pdf", "media"]);

function defaultProcessing(entry: CatalogueEntry): ProcessingMode {
  return HEAVY_CATEGORIES.has(entry.category) ? "worker" : "main";
}

function defaultKeywords(entry: CatalogueEntry): string[] {
  const words = `${entry.name} ${entry.description}`
    .toLowerCase()
    .split(/[^a-z0-9+#]+/)
    .filter((w) => w.length > 2);
  return [...new Set(words)];
}

function buildTool(entry: CatalogueEntry): ToolDefinition {
  const meta = TOOL_MANIFEST[entry.slug];
  const accepts: readonly InputKind[] = meta?.accepts ?? entry.accepts;
  return {
    id: entry.slug,
    slug: entry.slug,
    name: meta?.name ?? entry.name,
    description: meta?.description ?? entry.description,
    category: entry.category,
    categories: entry.categories,
    icon: entry.icon,
    keywords: meta?.keywords ? [...new Set([...meta.keywords, ...defaultKeywords(entry)])] : defaultKeywords(entry),
    accepts,
    outputs: meta?.outputs ?? [],
    processing: meta?.processing ?? defaultProcessing(entry),
    privacy: meta?.privacy ?? "local",
    batch: meta?.batch ?? /batch|multiple/i.test(entry.name),
    preview: meta?.preview ?? false,
    download: meta?.download ?? false,
    status: meta ? "implemented" : "planned",
    featuredIn: entry.featuredIn,
    steps: meta?.steps ?? [],
  };
}

export const TOOLS: readonly ToolDefinition[] = CATALOGUE.map(buildTool);

const BY_SLUG = new Map(TOOLS.map((t) => [t.slug, t]));

export function getTool(slug: string): ToolDefinition | undefined {
  return BY_SLUG.get(slug);
}

export function getToolOrThrow(slug: string): ToolDefinition {
  const tool = BY_SLUG.get(slug);
  if (!tool) throw new Error(`Unknown tool: ${slug}`);
  return tool;
}

export function toolsInCategory(category: CategoryId): ToolDefinition[] {
  return TOOLS.filter((t) => t.categories.includes(category));
}

export function categoryCount(category: CategoryId): number {
  return toolsInCategory(category).length;
}

export function implementedCount(category?: CategoryId): number {
  const pool = category ? toolsInCategory(category) : TOOLS;
  return pool.filter((t) => t.status === "implemented").length;
}

/** Recommended order: implemented first, then featured, then catalogue order. */
export function sortRecommended(tools: readonly ToolDefinition[], category?: CategoryId): ToolDefinition[] {
  const rank = (t: ToolDefinition) =>
    (t.status === "implemented" ? 0 : 2) + (category && t.featuredIn.includes(category) ? 0 : 1);
  return tools
    .map((t, i) => ({ t, i }))
    .sort((a, b) => rank(a.t) - rank(b.t) || a.i - b.i)
    .map(({ t }) => t);
}

export function featuredTools(category: CategoryId, limit = 3): ToolDefinition[] {
  const featured = toolsInCategory(category).filter((t) => t.featuredIn.includes(category));
  const implementedFirst = sortRecommended(featured, category);
  return implementedFirst.slice(0, limit);
}

/**
 * Related tools: same primary category first, then tools that share an input format,
 * excluding the tool itself. Implemented tools rank above planned ones.
 */
const GENERIC_WORDS = new Set(["tool", "tools", "converter", "generator", "online", "free", "and", "to", "the", "text", "file", "files"]);

function nameWords(t: ToolDefinition): Set<string> {
  return new Set(
    `${t.name} ${t.slug.replace(/-/g, " ")}`
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 1 && !GENERIC_WORDS.has(w)),
  );
}

export function relatedTools(tool: ToolDefinition, limit = 6): ToolDefinition[] {
  const own = nameWords(tool);
  const scored = TOOLS.filter((t) => t.slug !== tool.slug)
    .map((t) => {
      let score = 0;
      if (t.category === tool.category) score += 4;
      else if (t.categories.some((c) => tool.categories.includes(c))) score += 2;
      if (t.accepts.some((a) => tool.accepts.includes(a))) score += 2;
      if (t.status === "implemented") score += 3;
      let shared = 0;
      for (const w of nameWords(t)) if (own.has(w)) shared++;
      score += Math.min(shared, 2) * 4;
      return { t, score };
    })
    .filter((x) => x.score >= 4);
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((x) => x.t);
}

export function toolsAccepting(kind: InputKind): ToolDefinition[] {
  return TOOLS.filter((t) => t.accepts.includes(kind) || t.accepts.includes("any"));
}

export const TOTAL_TOOLS = TOOLS.length;
export const TOTAL_CATEGORIES = CATEGORIES.length;
