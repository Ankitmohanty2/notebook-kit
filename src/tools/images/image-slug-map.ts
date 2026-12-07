import type { ImageToolConfig } from "./configs";

const q = (def: number) => ({ type: "slider" as const, key: "quality", label: "Quality", default: def, min: 0.3, max: 1, step: 0.05 });
const max = (def: number) => ({ type: "slider" as const, key: "maxSide", label: "Max side (px)", default: def, min: 64, max: 4096, step: 1 });
const fmt = (format: string) => ({ op: "convert", action: "Convert", fixed: { format }, options: [q(0.9)] }) satisfies ImageToolConfig;
const op = (opName: string, action: string, options: ImageToolConfig["options"] = []) => ({ op: opName, action, options }) satisfies ImageToolConfig;

/** Extra catalogue image slugs → worker op configs. */
export const IMAGE_SLUG_MAP: Record<string, ImageToolConfig> = {
  "image-crop": op("crop", "Crop", [{ type: "slider", key: "cropPct", label: "Crop inset %", default: 10, min: 0, max: 45 }]),
  "circle-crop": op("crop", "Circle crop", [{ type: "toggle", key: "circle", label: "Circular mask", default: true }]),
  "rounded-corners": op("round", "Round corners", [{ type: "slider", key: "radius", label: "Radius px", default: 24, min: 4, max: 200 }]),
  "image-border": op("border", "Add border", [{ type: "slider", key: "border", label: "Border px", default: 8, min: 1, max: 80 }]),
  "sharpen-image": op("sharpen", "Sharpen", [{ type: "slider", key: "amount", label: "Amount", default: 1, min: 0.5, max: 3, step: 0.1 }]),
  "sepia-filter": op("sepia", "Sepia"),
  "gamma-correction": op("gamma", "Gamma", [{ type: "slider", key: "gamma", label: "Gamma", default: 1.2, min: 0.4, max: 2.5, step: 0.05 }]),
  "hue-shift": op("hue", "Hue", [{ type: "slider", key: "hue", label: "Degrees", default: 30, min: -180, max: 180 }]),
  "image-pixelate": op("pixelate", "Pixelate", [{ type: "slider", key: "block", label: "Block px", default: 8, min: 2, max: 32 }]),
  "vignette-effect": op("vignette", "Vignette", [{ type: "slider", key: "strength", label: "Strength", default: 0.5, min: 0.1, max: 1 }]),
  "image-watermark": op("watermark", "Watermark", [{ type: "text", key: "text", label: "Text", default: "DRAFT" }]),
  "add-caption": op("caption", "Caption", [{ type: "text", key: "caption", label: "Caption", default: "Photo caption" }, { type: "select", key: "pos", label: "Position", default: "bottom", choices: [{ value: "bottom", label: "Bottom" }, { value: "top", label: "Top" }] }]),
  "add-text-to-image": op("overlay-text", "Add text", [{ type: "text", key: "text", label: "Text", default: "Hello" }]),
  "remove-metadata": { op: "convert", action: "Strip metadata", fixed: { format: "png" }, options: [] },
  "image-dimensions": op("dimensions", "Dimensions"),
  "image-metadata": op("dimensions", "Metadata"),
  "image-viewer": fmt("png"),
  "batch-convert": fmt("webp"),
  "batch-crop": op("crop", "Batch crop", [{ type: "slider", key: "cropPct", label: "Inset %", default: 5, min: 0, max: 40 }]),
  "batch-compress-images": op("compress", "Batch", [max(1600), q(0.8)]),
  "placeholder-image": op("placeholder", "Generate", [{ type: "slider", key: "w", label: "Width", default: 800, min: 64, max: 1920 }, { type: "slider", key: "h", label: "Height", default: 600, min: 64, max: 1080 }]),
  "image-to-ico": op("resize", "ICO size", [{ type: "slider", key: "maxSide", label: "Size", default: 48, min: 16, max: 256 }]),
};