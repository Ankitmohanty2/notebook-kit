import { readFileSync } from "node:fs";

function explicitBeforeLoop(path) {
  const file = readFileSync(path, "utf8");
  const m = file.match(/const tools: Record<string, ToolComponent> = \{([\s\S]*?)\};\s*\n\nfor \(const slug/);
  if (!m) return null;
  return [...m[1].matchAll(/^\s*"([a-z0-9-]+)"/gm)].map((x) => x[1]);
}

function manifestSlugs(path) {
  const file = readFileSync(path, "utf8");
  return [...file.matchAll(/^\s+"([a-z0-9-]+)":/gm)].map((x) => x[1]);
}

const families = [
  { name: "design", tools: "src/tools/design/design-tools.tsx", manifest: "src/tools/design/manifest.ts", stub: "adjust options and paste input" },
  { name: "media", tools: "src/tools/media/media-tools.tsx", manifest: "src/tools/media/manifest.ts", stub: "ready." },
  { name: "business", tools: "src/tools/business/business-tools.tsx", manifest: "src/tools/business/manifest.ts", stub: "Generated locally" },
  { name: "social", tools: "src/tools/social/social-tools.tsx", manifest: "src/tools/social/manifest.ts", stub: null },
];

for (const f of families) {
  const all = manifestSlugs(f.manifest);
  const explicit = explicitBeforeLoop(f.tools);
  const fallback = all.filter((s) => !explicit.includes(s));
  console.log(`${f.name}: ${explicit.length} dedicated UI, ${fallback.length} loop/fallback of ${all.length}`);
  if (fallback.length && fallback.length <= 25) console.log("  fallback slugs:", fallback.join(", "));
  else if (fallback.length) console.log("  fallback slugs (first 10):", fallback.slice(0, 10).join(", "), "…");
}

const imageManifest = manifestSlugs("src/tools/images/manifest.ts");
const imageMap = [...readFileSync("src/tools/images/image-slug-map.ts", "utf8").matchAll(/^\s+"([a-z0-9-]+)":/gm)].map((x) => x[1]);
console.log(`images: ${imageMap.length} in slug-map, ${imageManifest.length} in manifest (all wired via imageTool + worker)`);