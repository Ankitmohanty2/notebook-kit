import { readFileSync } from "node:fs";

const slugs = [...readFileSync("src/tools/utilities/manifest.ts", "utf8").matchAll(/^\s+"([a-z0-9-]+)":/gm)].map((m) => m[1]);
const body = slugs.map((s) => `  "${s}",`).join("\n");
console.log(body);
console.error("count", slugs.length);