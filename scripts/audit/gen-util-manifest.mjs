import { readFileSync, writeFileSync } from "node:fs";

const cat = JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8")).tools;
const bySlug = Object.fromEntries(cat.map((t) => [t.slug, t.description]));
const slugs = [
  ...readFileSync("src/tools/utilities/util-tools.tsx", "utf8").matchAll(/^\s+"([a-z0-9-]+)":/gm),
].map((m) => m[1]);

const body = slugs
  .map((s) => {
    const desc = (bySlug[s] ?? "Local utility calculator.").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return `  "${s}": util("${desc}"),`;
  })
  .join("\n");

const file = `import { textEntry, type ManifestEntry } from "../manifest-helpers";

const TEST = "utilities/utilities.test.ts";

const util = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  ...textEntry(TEST, description, { accepts: [], outputs: ["text"], download: false, preview: true, ...extra }),
});

export const UTIL_MANIFEST: Record<string, ManifestEntry> = {
${body}
};
`;

writeFileSync("src/tools/utilities/manifest.ts", file);
console.log("Wrote", slugs.length, "entries");