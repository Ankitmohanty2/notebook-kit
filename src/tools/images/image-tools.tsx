"use client";

import type { OptionSpec, ToolComponent } from "../types";
import { IMAGE_MANIFEST } from "./manifest";
import { IMAGE_SLUG_MAP } from "./image-slug-map";
import { resolveImageConfig } from "./image-resolve";
import { AddTextToImageTool } from "./add-text-to-image-tool";
import { AppIconGeneratorTool } from "./app-icon-generator-tool";
import { FaviconGeneratorTool } from "./favicon-generator-tool";
import { imageTool } from "./image-tool";

const q = (def: number): OptionSpec => ({ type: "slider", key: "quality", label: "Quality", default: def, min: 0.3, max: 1, step: 0.05 });
const max = (def: number): OptionSpec => ({ type: "slider", key: "maxSide", label: "Max side (px)", default: def, min: 64, max: 4096, step: 1 });

const convert = (format: string, action: string) => imageTool({ op: "convert", action, fixed: { format }, options: [q(0.9)] });

export const IMAGE_TOOLS: Record<string, ToolComponent> = {
  "image-compress": imageTool({ op: "compress", action: "Compress", options: [max(2048), q(0.72)] }),
  "image-resize": imageTool({ op: "resize", action: "Resize", options: [max(1280)] }),
  "batch-resize": imageTool({ op: "resize", action: "Resize", options: [max(1280)] }),
  "image-convert": imageTool({
    op: "convert",
    action: "Convert",
    options: [
      {
        type: "select",
        key: "format",
        label: "Format",
        default: "png",
        choices: [
          { value: "png", label: "PNG" },
          { value: "jpeg", label: "JPEG" },
          { value: "webp", label: "WebP" },
        ],
      },
      q(0.9),
    ],
  }),
  "jpg-to-png": convert("png", "Convert to PNG"),
  "png-to-jpg": convert("jpeg", "Convert to JPEG"),
  "jpg-to-webp": convert("webp", "Convert to WebP"),
  "png-to-webp": convert("webp", "Convert to WebP"),
  "webp-to-jpg": convert("jpeg", "Convert to JPEG"),
  "webp-to-png": convert("png", "Convert to PNG"),
  "avif-to-jpg": convert("jpeg", "Convert to JPEG"),
  "avif-to-png": convert("png", "Convert to PNG"),
  "bmp-to-png": convert("png", "Convert to PNG"),
  "gif-to-png": convert("png", "Convert to PNG"),
  "image-rotate": imageTool({
    op: "rotate",
    action: "Rotate",
    options: [
      {
        type: "select",
        key: "angle",
        label: "Angle",
        default: "90",
        choices: [
          { value: "90", label: "90°" },
          { value: "180", label: "180°" },
          { value: "270", label: "270°" },
        ],
      },
    ],
  }),
  "batch-rotate": imageTool({ op: "rotate", action: "Rotate", options: [{ type: "select", key: "angle", label: "Angle", default: "90", choices: [{ value: "90", label: "90°" }] }] }),
  "image-flip": imageTool({
    op: "flip",
    action: "Flip",
    options: [
      { type: "toggle", key: "flipH", label: "Flip horizontal", default: true },
      { type: "toggle", key: "flipV", label: "Flip vertical", default: false },
    ],
  }),
  "grayscale-image": imageTool({ op: "grayscale", action: "Grayscale", options: [] }),
  "invert-image": imageTool({ op: "invert", action: "Invert", options: [] }),
  "blur-image": imageTool({ op: "blur", action: "Blur", options: [{ type: "slider", key: "radius", label: "Radius (px)", default: 4, min: 1, max: 20, step: 1 }] }),
  "image-to-base64": imageTool({ op: "to-base64", action: "Encode", options: [] }),
  "batch-compress": imageTool({ op: "compress", action: "Compress", options: [max(1920), q(0.7)] }),
  "image-optimizer": imageTool({ op: "compress", action: "Optimize", options: [max(1600), q(0.8)] }),
};

for (const [slug, cfg] of Object.entries(IMAGE_SLUG_MAP)) {
  if (!IMAGE_TOOLS[slug]) IMAGE_TOOLS[slug] = imageTool(cfg);
}

IMAGE_TOOLS["add-text-to-image"] = AddTextToImageTool;
IMAGE_TOOLS["app-icon-generator"] = AppIconGeneratorTool;
IMAGE_TOOLS["favicon-generator"] = FaviconGeneratorTool;

for (const slug of Object.keys(IMAGE_MANIFEST)) {
  if (!IMAGE_TOOLS[slug]) {
  IMAGE_TOOLS[slug] = slug.includes("to-jpg")
      ? imageTool({ op: "convert", action: "Convert to JPEG", fixed: { format: "jpeg" }, options: [q(0.9)] })
      : slug.includes("to-png")
        ? imageTool({ op: "convert", action: "Convert to PNG", fixed: { format: "png" }, options: [q(0.9)] })
        : imageTool(resolveImageConfig(slug));
  }
}