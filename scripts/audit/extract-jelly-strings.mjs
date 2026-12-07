import { readFileSync } from "node:fs";

const chunk = process.argv[2] ?? "../jellykitsite.github.io-main/_next/static/chunks/0vg8f3xii3kjz.js";
const s = readFileSync(chunk, "utf8");
const words = [...s.matchAll(/"([^"\\]{3,80})"/g)].map((m) => m[1]);
const hit = [...new Set(words)].filter((t) => /font|text|outline|position|color|download|preview|image|jpeg|webp|align|bold/i.test(t));
console.log(hit.sort().join("\n"));