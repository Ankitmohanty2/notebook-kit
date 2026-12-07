import { readFileSync, writeFileSync } from "node:fs";

/** Usage: node scripts/audit/gen-manifest.mjs <family> <helper> <testPath> <slug1> <slug2> ... */
const [, , family, helper, testPath, ...slugs] = process.argv;
if (!family || !helper || !testPath || !slugs.length) {
  console.error("Usage: gen-manifest.mjs family helper testPath slug...");
  process.exit(1);
}
const bySlug = Object.fromEntries(
  JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8")).tools.map((t) => [t.slug, t.description]),
);
const body = slugs
  .map((s) => {
    const desc = (bySlug[s] ?? "Runs locally in your browser.").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, " ");
    return `  "${s}": ${helper}("${desc}"),`;
  })
  .join("\n");
const file = `import { textEntry, type ManifestEntry } from "../manifest-helpers";

const TEST = "${testPath}";

const ${helper} = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  ...textEntry(TEST, description, extra),
});

export const ${family.toUpperCase()}_MANIFEST: Record<string, ManifestEntry> = {
${body}
};
`;
writeFileSync(`src/tools/${family}/manifest.ts`, file);
console.log("Wrote", slugs.length, "entries to", family);