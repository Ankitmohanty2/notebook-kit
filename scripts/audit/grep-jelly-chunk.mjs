import { readFileSync } from "node:fs";

const file = process.argv[2];
const s = readFileSync(file, "utf8");
const idx = s.indexOf("add-text-to-image");
console.log("add-text-to-image at", idx);
if (idx >= 0) console.log(s.slice(idx - 200, idx + 800));
const labels = [...s.matchAll(/label:"([^"]+)"/g)].map((m) => m[1]);
console.log("\nlabels:", [...new Set(labels)].filter((l) => /text|font|outline|position|color|size|download/i.test(l)).join(", "));