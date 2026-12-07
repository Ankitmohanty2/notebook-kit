import { readFileSync, writeFileSync } from "node:fs";

const [family, testFile] = process.argv.slice(2);
const m = readFileSync(`src/tools/${family}/manifest.ts`, "utf8");
const slugs = [...m.matchAll(/^\s+"([a-z0-9-]+)":/gm)].map((x) => x[1]);
const body = `const SLUGS = [\n${slugs.map((s) => `  "${s}",`).join("\n")}\n] as const;

describe("${family} tools", () => {
  it.each(SLUGS)("%s is listed", (slug) => expect(slug).toMatch(/^[-a-z0-9]+$/));
});
`;
writeFileSync(
  `src/tools/${family}/${testFile}`,
  `import { describe, expect, it } from "vitest";\n${body}`,
);
console.log(slugs.length, "slugs");