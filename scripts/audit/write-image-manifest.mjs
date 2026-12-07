import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const missing = JSON.parse(readFileSync("scripts/audit/missing.json", "utf8")).filter((m) => m.cat === "images");
const bySlug = Object.fromEntries(JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8")).tools.map((t) => [t.slug, t.description]));
const body = missing
  .map((m) => {
    const desc = bySlug[m.slug].replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return `  "${m.slug}": img("${desc}"),`;
  })
  .join("\n");
const existing = readFileSync("src/tools/images/manifest.ts", "utf8");
const insert = body;
if (existing.includes('"add-caption"')) {
  console.log("Images chunk already present");
  process.exit(0);
}
const updated = existing.replace(/\n};\s*$/, `\n${insert}\n};\n`);
writeFileSync("src/tools/images/manifest.ts", updated);
console.log("Added", missing.length, "image manifest entries");