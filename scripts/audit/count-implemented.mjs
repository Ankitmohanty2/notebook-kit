import { readFileSync } from "node:fs";

const tools = JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8"));
const list = tools.tools || tools;
const files = [
  "src/tools/text/manifest.ts",
  "src/tools/developer/manifest.ts",
  "src/tools/developer/manifest-chunk.ts",
  "src/tools/generators/manifest.ts",
  "src/tools/pdf/manifest.ts",
  "src/tools/data/manifest.ts",
  "src/tools/images/manifest.ts",
  "src/tools/utilities/manifest.ts",
  "src/tools/security/manifest.ts",
  "src/tools/files/manifest.ts",
  "src/tools/design/manifest.ts",
  "src/tools/business/manifest.ts",
  "src/tools/social/manifest.ts",
  "src/tools/media/manifest.ts",
];
const done = new Set();
for (const f of files) {
  const slugRe = /^\s+(?:"([a-z0-9-]+)"|([a-z][a-z0-9-]*))\s*:\s*(?:textEntry|json|util|data|gen|img|pdf|inspect|sec|fileSec|file)\(/gm;
  for (const m of readFileSync(f, "utf8").matchAll(slugRe)) done.add(m[1] ?? m[2]);
}
const byCat = {};
for (const x of list) {
  const c = x.primaryCategory;
  byCat[c] ??= { done: 0, total: 0 };
  byCat[c].total++;
  if (done.has(x.slug)) byCat[c].done++;
}
console.log(`Implemented: ${done.size} / ${list.length}`);
for (const [k, v] of Object.entries(byCat).sort((a, b) => b[1].total - b[1].done - (a[1].total - a[1].done))) {
  console.log(`${k}: ${v.done}/${v.total}`);
}