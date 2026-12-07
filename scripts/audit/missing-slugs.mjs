import { readFileSync, writeFileSync } from "node:fs";

const tools = JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8")).tools;
const families = ["text", "developer", "generators", "pdf", "data", "images", "utilities"];
const slugRe = /^\s+(?:"([a-z0-9-]+)"|([a-z][a-z0-9-]*))\s*:\s*(?:textEntry|json|util|data|gen|img|pdf|inspect)\(/gm;
const done = new Set();
for (const f of families) {
  for (const m of readFileSync(`src/tools/${f}/manifest.ts`, "utf8").matchAll(slugRe)) done.add(m[1] ?? m[2]);
}
const missing = tools.filter((t) => !done.has(t.slug));
writeFileSync(
  "scripts/audit/missing.json",
  JSON.stringify(
    missing.map((t) => ({ slug: t.slug, cat: t.primaryCategory, desc: t.description })),
    null,
    2,
  ),
);
console.log("missing", missing.length, "of", tools.length);
const by = {};
for (const m of missing) (by[m.cat] ??= []).push(m.slug);
for (const [k, v] of Object.entries(by).sort((a, b) => b[1].length - a[1].length)) console.log(k, v.length);