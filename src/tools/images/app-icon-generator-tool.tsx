"use client";

import { createIconPackTool } from "./icon-pack-tool";

export const AppIconGeneratorTool = createIconPackTool({
  op: "app-icons",
  filePrefix: "icon",
  zipDefault: "app-icons.zip",
  title: "Generate icons",
  hint: "Square crop from the center; all standard sizes up to this base are included in the ZIP.",
});