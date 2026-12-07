import { readFileSync, writeFileSync } from "node:fs";

const missing = JSON.parse(readFileSync("scripts/audit/missing.json", "utf8")).filter((m) => m.cat === "pdf");
const bySlug = Object.fromEntries(JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8")).tools.map((t) => [t.slug, t.description]));
const lines = missing.map((m) => {
  const desc = bySlug[m.slug].replace(/\\/g, "\\\\").replace(/"/g, '\\"');
  const inspectSlugs = new Set(["pdf-word-counter", "pdf-to-text"]);
  const helper = inspectSlugs.has(m.slug) ? "inspect" : "pdf";
  return `  "${m.slug}": ${helper}("${desc}"),`;
});
const existing = readFileSync("src/tools/pdf/manifest.ts", "utf8");
if (existing.includes('"pdf-to-text"')) {
  console.log("PDF chunk present");
  process.exit(0);
}
writeFileSync("src/tools/pdf/manifest.ts", existing.replace(/\n};\s*$/, `\n${lines.join("\n")}\n};\n`));
console.log("Added", missing.length, "pdf entries");