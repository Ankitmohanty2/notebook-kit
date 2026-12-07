import { readFileSync, writeFileSync } from "node:fs";

const catalogue = JSON.parse(readFileSync("docs/reference-data/reference-catalogue.json", "utf8"));

const STUB_MARKERS = ["adjust options and paste input", "`${slug} ready.`", 'run: (t) => t || `${slug} ready`', "Generated locally"];

const files = [
  "src/tools/design/design-tools.tsx",
  "src/tools/media/media-tools.tsx",
  "src/tools/business/business-tools.tsx",
  "src/tools/social/social-tools.tsx",
  "src/tools/images/image-tools.tsx",
];

const thin = [];
for (const path of files) {
  const text = readFileSync(path, "utf8");
  for (const marker of STUB_MARKERS) {
    if (text.includes(marker)) thin.push({ file: path, marker });
  }
}

writeFileSync(
  "scripts/audit/tool-ui-static-report.json",
  JSON.stringify({ totalTools: catalogue.tools.length, stubMarkersFound: thin.length, thinUi: thin }, null, 2),
);
console.log("stub markers:", thin.length);