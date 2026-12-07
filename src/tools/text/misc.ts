import { ToolError } from "../types";

/** URL slug: ASCII-folds accents, lowercases, and joins words with the separator. */
export function slugify(text: string, opts: { separator: string; lowercase: boolean; maxLength: number }): string {
  const sep = opts.separator;
  let s = text
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ß/g, "ss")
    .replace(/[æÆ]/g, "ae")
    .replace(/[øØ]/g, "o")
    .replace(/&/g, " and ")
    .replace(/[^A-Za-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(sep);
  if (opts.lowercase) s = s.toLowerCase();
  if (opts.maxLength > 0 && s.length > opts.maxLength) {
    s = s.slice(0, opts.maxLength);
    const cut = s.lastIndexOf(sep);
    if (sep && cut > opts.maxLength / 2) s = s.slice(0, cut);
  }
  return s;
}

/** One slug per input line. */
export const slugifyLines = (text: string, opts: Parameters<typeof slugify>[1]) =>
  text
    .split("\n")
    .map((l) => slugify(l, opts))
    .join("\n");

const BLOCK_TAGS = /<\/?(?:p|div|br|li|ul|ol|h[1-6]|tr|table|section|article|header|footer|blockquote|pre)\b[^>]*>/gi;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: "\u00A0" };

export function decodeEntities(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
    if (e[0] === "#") {
      const cp = e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10);
      return cp > 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : m;
    }
    return ENTITIES[e.toLowerCase()] ?? m;
  });
}

/**
 * Removes HTML tags as text, without parsing into a live DOM. Script/style contents and comments are
 * dropped; block elements become line breaks.
 */
export function stripHtmlTags(html: string, opts: { keepLineBreaks: boolean; decode: boolean }): string {
  let s = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|template)\b[\s\S]*?<\/\1\s*>/gi, "");
  s = opts.keepLineBreaks ? s.replace(BLOCK_TAGS, "\n") : s.replace(BLOCK_TAGS, " ");
  s = s.replace(/<\/?[a-z][^>]*>/gi, "");
  if (opts.decode) s = decodeEntities(s);
  return s
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Converts straight quotes, dashes and ellipses to typographic ones. */
export function smartQuotes(text: string, opts: { dashes: boolean; ellipsis: boolean }): string {
  let s = text
    .replace(/(^|[\s([{\u2014-])"/g, "$1\u201C")
    .replace(/"/g, "\u201D")
    .replace(/(\p{L})'(\p{L})/gu, "$1\u2019$2")
    .replace(/(^|[\s([{\u2014-])'/g, "$1\u2018")
    .replace(/'/g, "\u2019");
  if (opts.dashes) s = s.replace(/---/g, "\u2014").replace(/--/g, "\u2013").replace(/ - /g, " \u2013 ");
  if (opts.ellipsis) s = s.replace(/\.\.\./g, "\u2026");
  return s;
}

/** Makes invisible characters visible. */
export function visualizeWhitespace(text: string): string {
  return text
    .replace(/\r/g, "␍")
    .replace(/\t/g, "→\t")
    .replace(/ /g, "·")
    .replace(/\u00A0/g, "⍽")
    .replace(/[\u200B\u200C\u200D\u2060\uFEFF]/g, (c) => `⟨U+${c.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}⟩`)
    .replace(/\n/g, "¶\n");
}

export interface FindReplaceOptions {
  find: string;
  replace: string;
  regex: boolean;
  caseSensitive: boolean;
  wholeWord: boolean;
}

export function findReplace(text: string, o: FindReplaceOptions): { output: string; count: number } {
  if (!o.find) return { output: text, count: 0 };
  let source = o.regex ? o.find : o.find.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  if (o.wholeWord) source = `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`;
  let re: RegExp;
  try {
    re = new RegExp(source, `gu${o.caseSensitive ? "" : "i"}`);
  } catch (e) {
    throw new ToolError(`Invalid regular expression: ${(e as Error).message}`);
  }
  let count = 0;
  const output = text.replace(re, (...args) => {
    count++;
    if (!o.regex) return o.replace;
    // Expand $1, $&, $<name> like String.replace does.
    const groups = typeof args.at(-1) === "object" ? (args.at(-1) as Record<string, string>) : undefined;
    const match = args[0] as string;
    const captures = args.slice(1, groups ? -3 : -2) as string[];
    return o.replace.replace(/\$(\$|&|\d{1,2}|<[^>]+>)/g, (m, k: string) => {
      if (k === "$") return "$";
      if (k === "&") return match;
      if (k[0] === "<") return groups?.[k.slice(1, -1)] ?? "";
      const i = Number(k);
      return i >= 1 && i <= captures.length ? (captures[i - 1] ?? "") : m;
    });
  });
  return { output, count };
}
