import { readFileSync } from "node:fs";

const slugRe = /^\s+(?:"([a-z0-9-]+)"|([a-z][a-z0-9-]*))\s*:\s*(?:textEntry|json|util|data|gen|img|pdf|inspect)\(/gm;
const done = new Set();
for (const f of ["text", "developer", "generators", "pdf", "data", "images", "utilities"]) {
  const s = new Set();
  for (const m of readFileSync(`src/tools/${f}/manifest.ts`, "utf8").matchAll(slugRe)) s.add(m[1] ?? m[2]);
  console.log(f, s.size);
  for (const x of s) done.add(x);
}
console.log("union", done.size);