"use client";

import { textTool } from "../shared/text-tool";
import type { ToolComponent } from "../types";
import { ColorPickerTool } from "./color-picker-tool";
import { ContrastCheckerTool } from "./contrast-checker-tool";
import {
  colorBlindnessFilter,
  colorBlindnessSvgDefs,
  cssBlob,
  cssButton,
  cssPattern,
  fluidClamp,
  fontInspectorSample,
  fontPairing,
  glassmorphism,
  gridCalculator,
  neoBrutalism,
  neumorphism,
  noiseTexture,
  patternHero,
  simulateOnHex,
  spacingScale,
  textShadow,
  viewportMeta,
} from "./design-generators";
import { GradientGeneratorTool } from "./gradient-generator-tool";
import { PaletteGeneratorTool } from "./palette-generator-tool";
import { SvgInspectorTool, SvgOptimizerTool, SvgToPngTool, SvgToolsTool } from "./svg-design-tools";
import { BackgroundGeneratorTool, MeshGradientGeneratorTool } from "./wallpaper-tool";
import { boxShadow, clampFont, cssNoise, goldenSplit, pxToRem, typeScale } from "./design";
import { DESIGN_MANIFEST } from "./manifest";

const color = { type: "color" as const, key: "color", label: "Color", default: "#6366f1" };
const color2 = { type: "color" as const, key: "color2", label: "Accent", default: "#f472b6" };

const cssPreview = (run: (t: string, o: Record<string, string | number | boolean>) => string, opts?: Parameters<typeof textTool>[0]["options"]) =>
  textTool({
    run,
    options: opts,
    sample: " ",
    renderExtra: (css) => (
      <div
        className="m-4 flex min-h-32 items-center justify-center rounded border-2 border-line-soft p-6"
        dangerouslySetInnerHTML={{
          __html: `<style>.demo{${css}}</style><div class='demo w-full min-h-24 rounded-lg'></div>${colorBlindnessSvgDefs()}`,
        }}
      />
    ),
  });

export const DESIGN_TOOLS: Record<string, ToolComponent> = {
  "background-generator": BackgroundGeneratorTool,
  "gradient-generator": GradientGeneratorTool,
  "mesh-gradient-generator": MeshGradientGeneratorTool,
  "contrast-checker": ContrastCheckerTool,
  "palette-generator": PaletteGeneratorTool,
  "color-tools": ColorPickerTool,
  "px-to-rem": textTool({ run: (t, o) => pxToRem(Number(t) || 16, Number(o.base)), options: [{ type: "slider", key: "base", label: "Root px", default: 16, min: 10, max: 24 }], sample: "24" }),
  "responsive-font-calculator": textTool({ run: (_t, o) => clampFont(Number(o.min), Number(o.pref), Number(o.max)), options: [{ type: "slider", key: "min", label: "Min px", default: 14, min: 10, max: 24 }, { type: "slider", key: "pref", label: "Pref vw", default: 4, min: 2, max: 8 }, { type: "slider", key: "max", label: "Max px", default: 22, min: 16, max: 48 }], sample: " " }),
  "type-scale": textTool({ run: (_t, o) => typeScale(Number(o.base), Number(o.ratio), Number(o.steps)), options: [{ type: "slider", key: "base", label: "Base px", default: 16, min: 12, max: 24 }, { type: "text", key: "ratio", label: "Ratio", default: "1.25" }, { type: "slider", key: "steps", label: "Steps", default: 6, min: 3, max: 10 }], sample: " " }),
  "css-shadow": cssPreview((_t, o) => `box-shadow: ${boxShadow(Number(o.layers))};`, [{ type: "slider", key: "layers", label: "Layers", default: 3, min: 1, max: 6 }]),
  "css-noise-generator": cssPreview(() => cssNoise()),
  "golden-ratio": textTool({ run: (t) => goldenSplit(Number(t) || 100), sample: "100" }),
  "border-radius": cssPreview((_t, o) => `border-radius: ${o.tl}px ${o.tr}px ${o.br}px ${o.bl}px;`, [
    { type: "slider", key: "tl", label: "TL", default: 12, min: 0, max: 48 },
    { type: "slider", key: "tr", label: "TR", default: 12, min: 0, max: 48 },
    { type: "slider", key: "br", label: "BR", default: 12, min: 0, max: 48 },
    { type: "slider", key: "bl", label: "BL", default: 12, min: 0, max: 48 },
  ]),
  "clamp-generator": textTool({
    run: (_t, o) => fluidClamp(Number(o.min), Number(o.pref), Number(o.max)),
    options: [
      { type: "slider", key: "min", label: "Min px", default: 16, min: 10, max: 32 },
      { type: "slider", key: "pref", label: "Pref vw", default: 4, min: 2, max: 10 },
      { type: "slider", key: "max", label: "Max px", default: 24, min: 16, max: 48 },
    ],
    sample: " ",
  }),
  "color-blindness-simulator": textTool({
    run: (t, o) => simulateOnHex(t.trim() || "#6366f1", String(o.kind)),
    options: [{ type: "select", key: "kind", label: "Type", default: "deuteranopia", choices: [{ value: "protanopia", label: "Protanopia" }, { value: "deuteranopia", label: "Deuteranopia" }, { value: "tritanopia", label: "Tritanopia" }, { value: "achromatopsia", label: "Achromatopsia" }] }],
    sample: "#6366f1",
    renderExtra: (_o, opts) => (
      <div
        className="m-4 h-24 rounded-lg border-2 border-line-soft"
        style={{ background: "#6366f1", filter: colorBlindnessFilter(String(opts.kind)).replace(/^filter:\s*/, "") }}
      />
    ),
  }),
  "css-blob-generator": cssPreview((_t, o) => cssBlob(Number(o.radius), String(o.color)), [{ type: "slider", key: "radius", label: "Organic %", default: 42, min: 20, max: 80 }, color]),
  "css-button-generator": textTool({
    run: (_t, o) => cssButton(String(o.bg), String(o.fg), Number(o.radius), Number(o.pad)),
    options: [color, { type: "color", key: "fg", label: "Text", default: "#111827" }, { type: "slider", key: "radius", label: "Radius", default: 8, min: 0, max: 24 }, { type: "slider", key: "pad", label: "Padding", default: 12, min: 8, max: 24 }],
    sample: " ",
    renderExtra: (css) => <div className="m-4 p-4" dangerouslySetInnerHTML={{ __html: `<style>${css}</style><button type='button' class='btn'>Button</button>` }} />,
  }),
  "css-pattern-generator": cssPreview((_t, o) => cssPattern(String(o.kind), String(o.color), String(o.color2), Number(o.size)), [
    { type: "select", key: "kind", label: "Pattern", default: "dots", choices: [{ value: "dots", label: "Dots" }, { value: "grid", label: "Grid" }, { value: "stripes", label: "Stripes" }] },
    color,
    color2,
    { type: "slider", key: "size", label: "Cell px", default: 24, min: 8, max: 64 },
  ]),
  "font-inspector": textTool({
    run: (t, o) => fontInspectorSample(String(o.stack) || t),
    options: [{ type: "text", key: "stack", label: "Stack", default: "system-ui, sans-serif" }],
    sample: "The quick brown fox",
    renderExtra: (css) => <p className="m-4 text-lg" style={{ fontFamily: css.match(/font-family:([^;]+)/)?.[1] }}>The quick brown fox jumps over the lazy dog.</p>,
  }),
  "font-pairing": textTool({
    run: (_t, o) => fontPairing(Number(o.idx)),
    options: [{ type: "slider", key: "idx", label: "Pair #", default: 0, min: 0, max: 3 }],
    sample: " ",
  }),
  "glassmorphism-generator": cssPreview((_t, o) => glassmorphism(String(o.color), Number(o.blur), Number(o.opacity)), [
    color,
    { type: "slider", key: "blur", label: "Blur px", default: 12, min: 4, max: 32 },
    { type: "slider", key: "opacity", label: "Alpha", default: 0.55, min: 0.2, max: 0.9, step: 0.05 },
  ]),
  "grid-calculator": textTool({
    run: (_t, o) => gridCalculator(Number(o.cols), Number(o.gap), Number(o.max)),
    options: [
      { type: "slider", key: "cols", label: "Columns", default: 12, min: 1, max: 24 },
      { type: "slider", key: "gap", label: "Gap px", default: 16, min: 0, max: 48 },
      { type: "slider", key: "max", label: "Max width", default: 1200, min: 640, max: 1600 },
    ],
    sample: " ",
  }),
  "neo-brutalism-generator": cssPreview((_t, o) => neoBrutalism(String(o.color), Number(o.border)), [color, { type: "slider", key: "border", label: "Border px", default: 3, min: 2, max: 8 }]),
  "neumorphism-generator": cssPreview((_t, o) => neumorphism(String(o.color), Number(o.depth), Boolean(o.inset)), [
    { type: "color", key: "color", label: "Surface", default: "#e0e5ec" },
    { type: "slider", key: "depth", label: "Depth", default: 8, min: 4, max: 16 },
    { type: "toggle", key: "inset", label: "Inset", default: false },
  ]),
  "noise-texture-generator": cssPreview((_t, o) => noiseTexture(Number(o.opacity)), [{ type: "slider", key: "opacity", label: "Opacity", default: 0.2, min: 0.05, max: 0.5, step: 0.05 }]),
  "pattern-generator": cssPreview((_t, o) => patternHero(String(o.kind), String(o.color), String(o.color2)), [
    { type: "select", key: "kind", label: "Style", default: "zigzag", choices: [{ value: "zigzag", label: "Zigzag" }, { value: "dots", label: "Dots" }, { value: "grid", label: "Grid" }] },
    color,
    color2,
  ]),
  "spacing-calculator": textTool({
    run: (_t, o) => `:root {\n${spacingScale(Number(o.base), Number(o.steps))}\n}`,
    options: [
      { type: "slider", key: "base", label: "Base px", default: 4, min: 2, max: 8 },
      { type: "slider", key: "steps", label: "Steps", default: 8, min: 4, max: 12 },
    ],
    sample: " ",
  }),
  "svg-inspector": SvgInspectorTool,
  "svg-optimizer": SvgOptimizerTool,
  "svg-to-png": SvgToPngTool,
  "svg-tools": SvgToolsTool,
  "text-shadow-generator": cssPreview((_t, o) => `text-shadow: ${textShadow(Number(o.layers), String(o.color))}; color: #111; font-size: 2rem; font-weight: 800;`, [
    { type: "slider", key: "layers", label: "Layers", default: 4, min: 1, max: 8 },
    color,
  ]),
  "viewport-calculator": textTool({
    run: (_t, o) => viewportMeta(Number(o.width), Number(o.scale)),
    options: [
      { type: "slider", key: "width", label: "Width", default: 390, min: 320, max: 430 },
      { type: "slider", key: "scale", label: "Scale", default: 1, min: 0.5, max: 2, step: 0.1 },
    ],
    sample: " ",
  }),
};

for (const slug of Object.keys(DESIGN_MANIFEST)) {
  if (!DESIGN_TOOLS[slug]) throw new Error(`Missing design UI for ${slug}`);
}