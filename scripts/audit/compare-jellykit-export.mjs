// Compare Jellykit static export (local folder) with Notebook Kit catalogue + loaders.
// Usage: node scripts/audit/compare-jellykit-export.mjs [path-to-jellykitsite.github.io-main]
import { readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const jellyRoot = resolve(process.argv[2] ?? join("..", "jellykitsite.github.io-main"));
const toolsDir = join(jellyRoot, "tools");

const catalogue = JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8"));
const catSlugs = new Set((catalogue.tools ?? catalogue).map((t) => t.slug));

const jellySlugs = readdirSync(toolsDir)
  .filter((name) => statSync(join(toolsDir, name)).isDirectory())
  .sort();

const manifestFiles = [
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
const slugRe = /^\s+(?:"([a-z0-9-]+)"|([a-z][a-z0-9-]*))\s*:\s*(?:textEntry|json|util|data|gen|img|pdf|inspect|sec|fileSec|file)\(/gm;
const loaderSlugs = new Set();
for (const f of manifestFiles) {
  for (const m of readFileSync(f, "utf8").matchAll(slugRe)) loaderSlugs.add(m[1] ?? m[2]);
}

const onlyJelly = jellySlugs.filter((s) => !catSlugs.has(s));
const onlyCatalogue = [...catSlugs].filter((s) => !jellySlugs.includes(s)).sort();
const inJellyNoLoader = jellySlugs.filter((s) => catSlugs.has(s) && !loaderSlugs.has(s));
const loaderNoJelly = [...loaderSlugs].filter((s) => catSlugs.has(s) && !jellySlugs.includes(s));

const report = {
  jellyRoot,
  generatedAt: new Date().toISOString(),
  jellyToolDirs: jellySlugs.length,
  catalogueSlugs: catSlugs.size,
  loaderEntries: loaderSlugs.size,
  onlyOnJellyExport: onlyJelly,
  onlyInCatalogueNotJellyFolders: onlyCatalogue,
  catalogueToolsMissingLoader: inJellyNoLoader,
  loadersForMissingJellyFolder: loaderNoJelly,
};

mkdirSync("scripts/audit", { recursive: true });
writeFileSync("scripts/audit/jellykit-parity.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));