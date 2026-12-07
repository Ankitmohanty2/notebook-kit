import { readFileSync } from "node:fs";

const missing = JSON.parse(readFileSync("scripts/audit/missing.json", "utf8"));
const by = {};
for (const m of missing) (by[m.cat] ??= []).push(m.slug);
for (const [k, v] of Object.entries(by).sort()) console.log(k, v.join(" "));