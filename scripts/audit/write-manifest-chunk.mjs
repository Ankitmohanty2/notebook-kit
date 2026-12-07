import { mkdirSync, readFileSync, writeFileSync } from "node:fs";

const [family, exportName, testPath, helper, helperArgs, cats] = process.argv.slice(2);
const missing = JSON.parse(readFileSync("scripts/audit/missing.json", "utf8"));
const catsList = cats ? cats.split(",") : [family];
const slugs = missing.filter((m) => catsList.includes(m.cat)).map((m) => m.slug);
const bySlug = Object.fromEntries(
  JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8")).tools.map((t) => [t.slug, t.description]),
);
const body = slugs
  .map((s) => {
    const desc = (bySlug[s] ?? "Runs locally.").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
    return helper === "textEntry"
      ? `  "${s}": textEntry(TEST, "${desc}"),`
      : `  "${s}": ${helper}("${desc}"${helperArgs ? `, ${helperArgs}` : ""}),`;
  })
  .join("\n");
const out = `import { textEntry, type ManifestEntry } from "../manifest-helpers";
const TEST = "${testPath}";
${helper === "textEntry" ? "" : `const ${helper} = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => textEntry(TEST, description, extra);\n`}
export const ${exportName}: Record<string, ManifestEntry> = {
${body}
};
`;
mkdirSync(`src/tools/${family}`, { recursive: true });
writeFileSync(`src/tools/${family}/manifest.ts`, out.replace(/manifest-chunk/, "manifest"));
console.log("Wrote", slugs.length, "to", family);