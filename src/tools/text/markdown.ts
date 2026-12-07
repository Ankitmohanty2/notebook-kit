import { marked } from "marked";
import createDOMPurify from "dompurify";
import { diffLines } from "diff";
import { ToolError } from "../types";

function sanitizeHtml(html: string): string {
  const win = globalThis.window;
  if (win && typeof win.document !== "undefined") {
    return createDOMPurify(win).sanitize(html);
  }
  return html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "");
}

export function markdownToHtml(md: string): string {
  const html = marked.parse(md, { async: false }) as string;
  return sanitizeHtml(html);
}

export function formatMarkdown(md: string): string {
  return md
    .replace(/\t/g, "  ")
    .split(/\r?\n/)
    .map((l) => l.trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function markdownToc(md: string): string {
  const headings: string[] = [];
  for (const line of md.split(/\r?\n/)) {
    const m = line.match(/^(#{1,6})\s+(.+)$/);
    if (m) headings.push(`${"  ".repeat(m[1].length - 1)}- ${m[2].replace(/#+$/, "").trim()}`);
  }
  if (!headings.length) throw new ToolError("No # headings found.");
  return headings.join("\n");
}

export function markdownLinks(md: string): string {
  const links = new Set<string>();
  for (const m of md.matchAll(/\[([^\]]*)\]\(([^)]+)\)/g)) links.add(`${m[1] || "(no text)"}\t${m[2]}`);
  for (const m of md.matchAll(/<(https?:\/\/[^>]+)>/g)) links.add(`(autolink)\t${m[1]}`);
  if (!links.size) throw new ToolError("No markdown links found.");
  return [...links].sort().join("\n");
}

export function markdownDiff(before: string, after: string): string {
  const parts = diffLines(before, after);
  return parts
    .map((p) => {
      const prefix = p.added ? "+ " : p.removed ? "- " : "  ";
      return p.value
        .split(/\r?\n/)
        .filter((l, i, a) => l.length > 0 || i < a.length - 1)
        .map((l) => prefix + l)
        .join("\n");
    })
    .join("");
}

export function htmlToMarkdown(html: string): string {
  let s = html
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<\/h([1-6])>/gi, (_, n) => `${"#".repeat(Number(n))} `)
    .replace(/<h[1-6][^>]*>/gi, "")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<\/li>/gi, "\n");
  s = s.replace(/<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, "[$2]($1)");
  s = s.replace(/<[^>]+>/g, "");
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}