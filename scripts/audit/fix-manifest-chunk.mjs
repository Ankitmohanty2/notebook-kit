import { readFileSync, writeFileSync } from "node:fs";

const path = "src/tools/developer/manifest-chunk.ts";
const s = readFileSync(path, "utf8").replace(/textEntry\("([^"]+)"\)/g, 'textEntry(TEST, "$1")');
writeFileSync(path, s);