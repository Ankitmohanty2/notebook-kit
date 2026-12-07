import { ToolError } from "../types";

/**
 * Parses page ranges such as "1-3, 5, 8-" or "last" into groups of zero-based page indices.
 * Pages are 1-based in the input; "-3" means from the first page, "8-" to the last.
 */
export function parseRangeGroups(spec: string, pageCount: number): number[][] {
  const parts = spec
    .split(/[,;]/)
    .map((p) => p.trim().toLowerCase())
    .filter(Boolean);
  if (!parts.length) throw new ToolError("Enter the pages to use, e.g. 1-3, 5, 8-.");
  const page = (s: string, part: string): number => {
    if (s === "last" || s === "end") return pageCount;
    if (!/^\d+$/.test(s)) throw new ToolError(`“${part}” isn’t a page number or range.`);
    const n = Number(s);
    if (n < 1 || n > pageCount) {
      throw new ToolError(`Page ${n} doesn’t exist; this PDF has ${pageCount} page${pageCount === 1 ? "" : "s"}.`);
    }
    return n;
  };
  return parts.map((part) => {
    const m = /^([^-–]*)\s*[-–]\s*([^-–]*)$/.exec(part);
    if (!m) return [page(part, part) - 1];
    const from = m[1].trim() ? page(m[1].trim(), part) : 1;
    const to = m[2].trim() ? page(m[2].trim(), part) : pageCount;
    const step = from <= to ? 1 : -1;
    const out: number[] = [];
    for (let p = from; p !== to + step; p += step) out.push(p - 1);
    return out;
  });
}

/** Flat list of pages in the order given (duplicates kept). */
export function parsePageList(spec: string, pageCount: number): number[] {
  return parseRangeGroups(spec, pageCount).flat();
}

/** Sorted set of distinct pages. */
export function parsePageSet(spec: string, pageCount: number): number[] {
  return [...new Set(parsePageList(spec, pageCount))].sort((a, b) => a - b);
}

/** Groups of consecutive `size` pages: [[0..size-1], [size..], …]. */
export function chunkPages(pageCount: number, size: number): number[][] {
  const n = Math.round(size);
  if (!(n >= 1)) throw new ToolError("Pages per file must be at least 1.");
  const out: number[][] = [];
  for (let i = 0; i < pageCount; i += n) out.push(Array.from({ length: Math.min(n, pageCount - i) }, (_, k) => i + k));
  return out;
}

/** Human description of a group, e.g. "pages 1–3". */
export function describeGroup(pages: number[]): string {
  if (pages.length === 1) return `page ${pages[0] + 1}`;
  const contiguous = pages.every((p, i) => i === 0 || p === pages[i - 1] + 1);
  return contiguous ? `pages ${pages[0] + 1}–${pages.at(-1)! + 1}` : `${pages.length} pages`;
}
