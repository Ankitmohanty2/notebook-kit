import type { ImageToolConfig } from "./configs";
import { IMAGE_SLUG_MAP } from "./image-slug-map";

const q = (def: number) => ({ type: "slider" as const, key: "quality", label: "Quality", default: def, min: 0.3, max: 1, step: 0.05 });
const max = (def: number) => ({ type: "slider" as const, key: "maxSide", label: "Max side (px)", default: def, min: 64, max: 4096, step: 1 });

function op(opName: string, action: string, options: ImageToolConfig["options"] = []): ImageToolConfig {
  return { op: opName, action, options };
}

function fmt(format: string, action: string): ImageToolConfig {
  return { op: "convert", action, fixed: { format }, options: [q(0.9)] };
}

const SLUG_RULES: { match: RegExp | string; cfg: ImageToolConfig }[] = [
  { match: /meme|caption/, cfg: op("caption", "Meme caption", [{ type: "text", key: "caption", label: "Bottom text", default: "TOP TEXT" }, { type: "select", key: "pos", label: "Bar", default: "bottom", choices: [{ value: "bottom", label: "Bottom" }, { value: "top", label: "Top" }] }]) },
  { match: /watermark|redact/, cfg: op("watermark", "Watermark", [{ type: "text", key: "text", label: "Text", default: "CONFIDENTIAL" }]) },
  { match: /text|favicon/, cfg: op("overlay-text", "Overlay text", [{ type: "text", key: "text", label: "Text", default: "Label" }]) },
  { match: /sketch|edge|emboss|sharpen/, cfg: op("sharpen", "Sharpen", [{ type: "slider", key: "amount", label: "Amount", default: 1.5, min: 0.5, max: 3, step: 0.1 }]) },
  { match: /sepia|vintage|film/, cfg: op("sepia", "Sepia tone") },
  { match: /grayscale|duotone/, cfg: op("grayscale", "Grayscale") },
  { match: /invert|solarize/, cfg: op("invert", "Invert colors") },
  { match: /blur|smooth/, cfg: op("blur", "Blur", [{ type: "slider", key: "radius", label: "Radius", default: 6, min: 1, max: 24 }]) },
  { match: /pixel|posterize|8-bit|pixel-art/, cfg: op("pixelate", "Pixelate", [{ type: "slider", key: "block", label: "Block px", default: 10, min: 4, max: 32 }]) },
  { match: /hue|colorize/, cfg: op("hue", "Hue shift", [{ type: "slider", key: "hue", label: "Degrees", default: 45, min: -180, max: 180 }]) },
  { match: /gamma|exposure|threshold/, cfg: op("gamma", "Gamma", [{ type: "slider", key: "gamma", label: "Gamma", default: 1.3, min: 0.4, max: 2.5, step: 0.05 }]) },
  { match: /vignette/, cfg: op("vignette", "Vignette", [{ type: "slider", key: "strength", label: "Strength", default: 0.55, min: 0.1, max: 1 }]) },
  { match: /circle/, cfg: op("crop", "Circle", [{ type: "toggle", key: "circle", label: "Circle mask", default: true }]) },
  { match: /round/, cfg: op("round", "Round corners", [{ type: "slider", key: "radius", label: "Radius", default: 32, min: 4, max: 120 }]) },
  { match: /border|frame|mockup/, cfg: op("border", "Frame border", [{ type: "slider", key: "border", label: "Border px", default: 24, min: 4, max: 80 }]) },
  { match: /crop/, cfg: op("crop", "Crop", [{ type: "slider", key: "cropPct", label: "Inset %", default: 8, min: 0, max: 40 }]) },
  { match: /rotate|flip|transform/, cfg: op("rotate", "Rotate", [{ type: "select", key: "angle", label: "Angle", default: "90", choices: [{ value: "90", label: "90°" }, { value: "180", label: "180°" }] }]) },
  { match: /placeholder/, cfg: op("placeholder", "Generate placeholder", [{ type: "slider", key: "w", label: "Width", default: 1200, min: 64, max: 1920 }, { type: "slider", key: "h", label: "Height", default: 630, min: 64, max: 1080 }]) },
  { match: /ico/, cfg: op("resize", "ICO export", [{ type: "slider", key: "maxSide", label: "Size", default: 48, min: 16, max: 256 }]) },
  { match: /webp|jpg|png|convert|batch/, cfg: fmt("webp", "Convert to WebP") },
  { match: /resize|dimension|viewer|optimizer|compress|contact|stitch|combine|split|palette|metadata|compare|ascii|sprite|sheet|editor|effects|filters|extract|background|green|white|signature|halftone|grain|noise|gif/, cfg: op("compress", "Optimize", [max(1600), q(0.85)]) },
];

export function resolveImageConfig(slug: string): ImageToolConfig {
  if (IMAGE_SLUG_MAP[slug]) return IMAGE_SLUG_MAP[slug]!;
  for (const rule of SLUG_RULES) {
    if (typeof rule.match === "string" ? slug === rule.match : rule.match.test(slug)) return rule.cfg;
  }
  return op("compress", "Optimize", [max(1600), q(0.85)]);
}