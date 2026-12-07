import type { CategoryId, InputKind, ToolDefinition } from "@/lib/registry/types";

/** Words users type for a format, mapped to the registry's input kinds. */
export const FORMAT_ALIASES: Record<string, InputKind> = {
  image: "image", images: "image", photo: "image", picture: "image", png: "image", jpg: "image",
  jpeg: "image", webp: "image", avif: "image", gif: "image", bmp: "image", heic: "image", ico: "image",
  svg: "svg", pdf: "pdf", text: "text", txt: "text", json: "json", csv: "csv", tsv: "csv",
  xml: "xml", yaml: "yaml", yml: "yaml", sql: "sql", html: "html", htm: "html", markdown: "markdown",
  md: "markdown", audio: "audio", mp3: "audio", wav: "audio", ogg: "audio", flac: "audio", m4a: "audio",
  video: "video", mp4: "video", webm: "video", mov: "video", zip: "zip", archive: "zip", font: "font",
  ttf: "font", otf: "font", woff: "font", woff2: "font",
};

export interface SearchableTool {
  slug: string;
  name: string;
  description: string;
  category: CategoryId;
  categoryLabel: string;
  icon: string;
  keywords: readonly string[];
  accepts: readonly InputKind[];
  implemented: boolean;
}

export interface SearchResult {
  tool: SearchableTool;
  score: number;
}

export function tokenize(query: string): string[] {
  return query
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .split(/[\s,/]+/)
    .map((t) => t.trim())
    .filter(Boolean);
}

function wordStarts(haystack: string, token: string): boolean {
  return haystack.split(/[^a-z0-9+#]+/).some((w) => w.startsWith(token));
}

/** Score of one token against one tool; 0 means no match. */
function scoreToken(tool: SearchableTool, token: string, name: string, desc: string): number {
  let best = 0;
  if (name === token) best = 100;
  else if (name.startsWith(token)) best = 60;
  else if (wordStarts(name, token)) best = 40;
  else if (name.includes(token)) best = 25;

  for (const k of tool.keywords) {
    if (k === token) best = Math.max(best, 24);
    else if (k.startsWith(token)) best = Math.max(best, 16);
  }
  const format = FORMAT_ALIASES[token];
  if (format && tool.accepts.includes(format)) best = Math.max(best, 18);
  if (tool.category === token || tool.categoryLabel.toLowerCase() === token) best = Math.max(best, 14);
  if (tool.slug.includes(token)) best = Math.max(best, 12);
  if (best === 0 && desc.includes(token)) best = 6;
  return best;
}

/**
 * Ranks tools for a query. Every token must match something (AND semantics);
 * implemented tools get a small boost so working tools surface first.
 */
export function searchTools(tools: readonly SearchableTool[], query: string, limit = 50): SearchResult[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) return [];
  const results: SearchResult[] = [];
  for (const tool of tools) {
    const name = tool.name.toLowerCase();
    const desc = tool.description.toLowerCase();
    let total = 0;
    let ok = true;
    for (const token of tokens) {
      const s = scoreToken(tool, token, name, desc);
      if (s === 0) {
        ok = false;
        break;
      }
      total += s;
    }
    if (!ok) continue;
    if (tool.implemented) total += 8;
    results.push({ tool, score: total });
  }
  results.sort((a, b) => b.score - a.score || a.tool.name.localeCompare(b.tool.name));
  return results.slice(0, limit);
}

export interface HighlightPart {
  text: string;
  match: boolean;
}

/** Splits text into parts, marking case-insensitive occurrences of any token. */
export function highlight(text: string, query: string): HighlightPart[] {
  const tokens = tokenize(query).sort((a, b) => b.length - a.length);
  if (tokens.length === 0) return [{ text, match: false }];
  const lower = text.toLowerCase();
  const marks = new Array<boolean>(text.length).fill(false);
  for (const token of tokens) {
    let from = 0;
    while (from <= lower.length - token.length) {
      const i = lower.indexOf(token, from);
      if (i === -1) break;
      for (let j = i; j < i + token.length; j++) marks[j] = true;
      from = i + token.length;
    }
  }
  const parts: HighlightPart[] = [];
  let i = 0;
  while (i < text.length) {
    const m = marks[i];
    let j = i;
    while (j < text.length && marks[j] === m) j++;
    parts.push({ text: text.slice(i, j), match: m });
    i = j;
  }
  return parts;
}

export function toSearchable(tool: ToolDefinition, categoryLabel: string): SearchableTool {
  return {
    slug: tool.slug,
    name: tool.name,
    description: tool.description,
    category: tool.category,
    categoryLabel,
    icon: tool.icon,
    keywords: tool.keywords,
    accepts: tool.accepts,
    implemented: tool.status === "implemented",
  };
}
