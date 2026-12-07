"use client";

import { createIconPackTool } from "./icon-pack-tool";

export const FaviconGeneratorTool = createIconPackTool({
  op: "favicon-pack",
  filePrefix: "favicon",
  zipDefault: "favicon-pack.zip",
  title: "Generate favicons",
  hint: "Square-cropped PNGs for browser tabs, PWA, and Apple touch (ZIP includes common sizes).",
});