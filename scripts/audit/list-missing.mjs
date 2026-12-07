import { readFileSync } from "node:fs";

const list = JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8"));
const tools = list.tools || list;
const done = new Set();
for (const f of ["text", "developer", "generators", "pdf", "data", "images", "utilities"]) {
  const slugRe = /^\s+(?:"([a-z0-9-]+)"|([a-z][a-z0-9-]*))\s*:\s*(?:textEntry|json|util|data|gen|img|pdf|inspect)\(/gm;
  for (const m of readFileSync(`src/tools/${f}/manifest.ts`, "utf8").matchAll(slugRe)) done.add(m[1] ?? m[2]);
}
const by = (cat) => tools.filter((x) => x.primaryCategory === cat && !done.has(x.slug)).map((x) => x.slug);
for (const cat of ["data", "developer", "text", "security", "utilities", "images"]) {
  const m = by(cat);
  console.log(`\n## ${cat} (${m.length} missing)`);
  console.log(m.join("\n"));
}