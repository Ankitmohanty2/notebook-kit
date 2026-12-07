import { shuffle } from "@/lib/random";

const split = (text: string) => text.split(/\r?\n/);

export function removeDuplicateLines(text: string, opts: { caseSensitive: boolean; trim: boolean; keepEmpty: boolean }): string {
  const seen = new Set<string>();
  return split(text)
    .filter((line) => {
      let key = opts.trim ? line.trim() : line;
      if (!opts.caseSensitive) key = key.toLowerCase();
      if (key === "" && opts.keepEmpty) return true;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .join("\n");
}

export function removeEmptyLines(text: string, opts: { whitespaceIsEmpty: boolean }): string {
  return split(text)
    .filter((l) => (opts.whitespaceIsEmpty ? l.trim() !== "" : l !== ""))
    .join("\n");
}

/** Collapses runs of spaces and tabs inside lines, trims each line, and limits blank lines to one. */
export function removeExtraSpaces(text: string, opts: { collapseBlankLines: boolean }): string {
  const lines = split(text).map((l) => l.replace(/[ \t\u00A0]+/g, " ").trim());
  const out = opts.collapseBlankLines ? lines.filter((l, i) => !(l === "" && lines[i - 1] === "")) : lines;
  return out.join("\n");
}

export function trimWhitespace(text: string, opts: { mode: "both" | "start" | "end" }): string {
  const fn = opts.mode === "start" ? (l: string) => l.trimStart() : opts.mode === "end" ? (l: string) => l.trimEnd() : (l: string) => l.trim();
  return split(text).map(fn).join("\n");
}

export function reverseLines(text: string): string {
  return split(text).reverse().join("\n");
}

export function shuffleLines(text: string): string {
  return shuffle(split(text)).join("\n");
}

export type SortMode = "alpha" | "natural" | "length";

export function sortLines(
  text: string,
  opts: { mode: SortMode; descending: boolean; caseSensitive: boolean; unique: boolean; removeEmpty: boolean },
): string {
  let lines = split(text);
  if (opts.removeEmpty) lines = lines.filter((l) => l.trim() !== "");
  if (opts.unique) lines = [...new Set(lines)];
  const collator = new Intl.Collator(undefined, {
    numeric: opts.mode === "natural",
    sensitivity: opts.caseSensitive ? "variant" : "base",
  });
  const cmp =
    opts.mode === "length"
      ? (a: string, b: string) => a.length - b.length || collator.compare(a, b)
      : (a: string, b: string) => collator.compare(a, b);
  lines.sort(cmp);
  if (opts.descending) lines.reverse();
  return lines.join("\n");
}

export function addLineNumbers(text: string, opts: { start: number; separator: string; pad: boolean; skipEmpty: boolean }): string {
  const lines = split(text);
  const start = Number.isFinite(opts.start) ? Math.trunc(opts.start) : 1;
  const width = String(start + lines.length - 1).length;
  let n = start;
  return lines
    .map((line) => {
      if (opts.skipEmpty && line.trim() === "") return line;
      const label = opts.pad ? String(n).padStart(width, " ") : String(n);
      n++;
      return `${label}${opts.separator}${line}`;
    })
    .join("\n");
}
