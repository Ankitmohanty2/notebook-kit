// Parses saved reference category pages into a machine-readable catalogue.
// Usage: node scripts/audit/parse-reference.mjs <dir-with-category-html> <sitemap.xml>
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const [, , htmlDir, sitemapPath] = process.argv;
if (!htmlDir || !sitemapPath) {
  console.error("usage: parse-reference.mjs <htmlDir> <sitemap.xml>");
  process.exit(1);
}

const CATEGORIES = [
  "images", "pdf", "data", "developer", "text", "design", "career",
  "files", "utilities", "business", "social", "security", "media",
];

const decode = (s) =>
  s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .trim();

const tools = new Map();

for (const cat of CATEGORIES) {
  const html = readFileSync(join(htmlDir, `${cat}.html`), "utf8");
  const cardRe = /<a data-cat="([a-z]+)" data-tool="([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/a>/g;
  for (const m of html.matchAll(cardRe)) {
    const [, primary, slug, body] = m;
    const name = body.match(/<h3[^>]*>([\s\S]*?)<\/h3>/)?.[1];
    if (!name) continue; // compact cards (popular strip) lack h3; full grid cards have it
    const description = body.match(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/)?.[1] ?? "";
    const icon = body.match(/lucide lucide-([a-z0-9-]+)/)?.[1] ?? null;
    const formats = [...body.matchAll(/font-mono text-\[9\.5px\][^>]*>([^<]+)</g)].map((f) => decode(f[1]));
    const featured = /Featured/.test(body);
    const entry = tools.get(slug) ?? {
      slug,
      name: decode(name),
      description: decode(description),
      primaryCategory: primary,
      icon,
      formats: [],
      listedIn: [],
      featuredIn: [],
    };
    for (const f of formats) {
      for (const part of f.split("·").map((p) => p.trim()).filter(Boolean)) {
        if (!entry.formats.includes(part)) entry.formats.push(part);
      }
    }
    if (!entry.listedIn.includes(cat)) entry.listedIn.push(cat);
    if (featured && !entry.featuredIn.includes(cat)) entry.featuredIn.push(cat);
    tools.set(slug, entry);
  }
}

const sitemap = readFileSync(sitemapPath, "utf8");
const sitemapSlugs = new Set(
  [...sitemap.matchAll(/<loc>https:\/\/jellykit\.site\/tools\/([^/]+)\/<\/loc>/g)].map((m) => m[1]),
);

const missing = [...sitemapSlugs].filter((s) => !tools.has(s));
const extra = [...tools.keys()].filter((s) => !sitemapSlugs.has(s));

const perCategory = Object.fromEntries(
  CATEGORIES.map((c) => [c, [...tools.values()].filter((t) => t.listedIn.includes(c)).length]),
);
const perPrimary = Object.fromEntries(
  CATEGORIES.map((c) => [c, [...tools.values()].filter((t) => t.primaryCategory === c).length]),
);

const out = {
  source: "https://jellykit.site/",
  capturedAt: new Date().toISOString(),
  sitemapToolCount: sitemapSlugs.size,
  parsedToolCount: tools.size,
  missingFromCategoryPages: missing,
  notInSitemap: extra,
  listedPerCategory: perCategory,
  primaryPerCategory: perPrimary,
  tools: [...tools.values()].sort((a, b) => a.slug.localeCompare(b.slug)),
};

const outDir = resolve("docs/reference-data");
mkdirSync(outDir, { recursive: true });
writeFileSync(join(outDir, "reference-catalogue.json"), JSON.stringify(out, null, 2));
console.log(JSON.stringify({ ...out, tools: undefined }, null, 2));
