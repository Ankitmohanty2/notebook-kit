import { ToolError } from "../types";

export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface Hsla {
  h: number;
  s: number;
  l: number;
  a: number;
}

export function clamp255(n: number) {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function parseHex(input: string): Rgba {
  let h = input.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (h.length === 8) {
    const n = parseInt(h, 16);
    if (!Number.isFinite(n)) throw new ToolError("Invalid HEX color.");
    return { r: (n >> 24) & 255, g: (n >> 16) & 255, b: (n >> 8) & 255, a: (n & 255) / 255 };
  }
  if (h.length !== 6) throw new ToolError("Use #RGB, #RRGGBB or #RRGGBBAA.");
  const n = parseInt(h, 16);
  if (!Number.isFinite(n)) throw new ToolError("Invalid HEX color.");
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: 1 };
}

export function rgbaToHex({ r, g, b, a }: Rgba, withAlpha = false): string {
  const hex = [r, g, b].map((c) => clamp255(c).toString(16).padStart(2, "0")).join("");
  if (!withAlpha || a >= 1) return `#${hex}`;
  const al = clamp255(a * 255).toString(16).padStart(2, "0");
  return `#${hex}${al}`;
}

export function rgbToHsl({ r, g, b, a }: Rgba): Hsla {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d) {
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / d + 2) * 60;
        break;
      default:
        h = ((rn - gn) / d + 4) * 60;
        break;
    }
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100), a };
}

export function hslToRgb({ h, s, l, a }: Hsla): Rgba {
  const sn = s / 100;
  const ln = l / 100;
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = ln - c / 2;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return { r: clamp255((rp + m) * 255), g: clamp255((gp + m) * 255), b: clamp255((bp + m) * 255), a };
}

export interface Hsv {
  h: number;
  s: number;
  v: number;
}

export function hsvToRgb({ h, s, v }: Hsv, a = 1): Rgba {
  const sn = s / 100;
  const vn = v / 100;
  const c = vn * sn;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = vn - c;
  let rp = 0;
  let gp = 0;
  let bp = 0;
  if (h < 60) [rp, gp, bp] = [c, x, 0];
  else if (h < 120) [rp, gp, bp] = [x, c, 0];
  else if (h < 180) [rp, gp, bp] = [0, c, x];
  else if (h < 240) [rp, gp, bp] = [0, x, c];
  else if (h < 300) [rp, gp, bp] = [x, 0, c];
  else [rp, gp, bp] = [c, 0, x];
  return { r: clamp255((rp + m) * 255), g: clamp255((gp + m) * 255), b: clamp255((bp + m) * 255), a };
}

export function rgbToHsv({ r, g, b, a }: Rgba) {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d) {
    switch (max) {
      case rn:
        h = ((gn - bn) / d + (gn < bn ? 6 : 0)) * 60;
        break;
      case gn:
        h = ((bn - rn) / d + 2) * 60;
        break;
      default:
        h = ((rn - gn) / d + 4) * 60;
        break;
    }
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s: s * 100, v: max * 100, a };
}

/** Display formats for the picker panel. */
export function colorFormats(rgba: Rgba) {
  const hex = rgbaToHex(rgba);
  const { h, s, l, a } = rgbToHsl(rgba);
  const hsv = rgbToHsv(rgba);
  const alphaPct = Math.round(a * 100);
  const rgbStr = a < 1 ? `rgba(${rgba.r}, ${rgba.g}, ${rgba.b}, ${a.toFixed(2)})` : `rgb(${rgba.r}, ${rgba.g}, ${rgba.b})`;
  return {
    hex,
    rgb: rgbStr,
    hsl: a < 1 ? `hsla(${h}, ${s}%, ${l}%, ${a.toFixed(2)})` : `hsl(${h}, ${s}%, ${l}%)`,
    hsv: `hsv(${Math.round(hsv.h)}, ${Math.round(hsv.s)}%, ${Math.round(hsv.v)}%)`,
    cssVar: `--color: ${hex};`,
    oklch: rgbToOklchString(rgba),
    hsla: { h, s, l, a },
  };
}

/** sRGB → OKLCH string (display accuracy suitable for a picker). */
export function rgbToOklchString({ r, g, b }: Rgba): string {
  const lr = srgbToLinear(r / 255);
  const lg = srgbToLinear(g / 255);
  const lb = srgbToLinear(b / 255);
  const l = 0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb;
  const m = 0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb;
  const s = 0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb;
  const l_ = Math.cbrt(0.8189330101 * l + 0.3618667424 * m - 0.1288597127 * s);
  const m_ = Math.cbrt(0.0329845446 * l + 0.9293118715 * m + 0.0361456387 * s);
  const s_ = Math.cbrt(0.0482003018 * l + 0.2643662691 * m + 0.633851707 * s);
  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const b2 = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;
  const C = Math.sqrt(a * a + b2 * b2);
  let H = (Math.atan2(b2, a) * 180) / Math.PI;
  if (H < 0) H += 360;
  return `oklch(${(L * 100).toFixed(1)}% ${C.toFixed(3)} ${H.toFixed(1)})`;
}

function srgbToLinear(c: number) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function mixRgb(a: Rgba, b: Rgba, t: number): Rgba {
  return {
    r: clamp255(a.r + (b.r - a.r) * t),
    g: clamp255(a.g + (b.g - a.g) * t),
    b: clamp255(a.b + (b.b - a.b) * t),
    a: a.a + (b.a - a.a) * t,
  };
}

export function tintsAndShades(base: Rgba, n = 6): { tints: string[]; shades: string[] } {
  const white: Rgba = { r: 255, g: 255, b: 255, a: base.a };
  const black: Rgba = { r: 0, g: 0, b: 0, a: base.a };
  const tints = Array.from({ length: n }, (_, i) => rgbaToHex(mixRgb(base, white, (i + 1) / (n + 1))));
  const shades = Array.from({ length: n }, (_, i) => rgbaToHex(mixRgb(base, black, (i + 1) / (n + 1))));
  return { tints, shades };
}

export function harmonyColors(h: number, s: number, l: number, a: number, mode: "complementary" | "analogous" | "triadic") {
  const hues =
    mode === "complementary"
      ? [h, (h + 180) % 360]
      : mode === "analogous"
        ? [h, (h + 30) % 360, (h + 330) % 360]
        : [h, (h + 120) % 360, (h + 240) % 360];
  return hues.map((hue) => rgbaToHex(hslToRgb({ h: hue, s, l, a })));
}

export function paletteFromHue(h: number, count = 8) {
  return Array.from({ length: count }, (_, i) => {
    const l = 28 + (i * 44) / Math.max(1, count - 1);
    const s = 55 + (i % 3) * 12;
    return rgbaToHex(hslToRgb({ h, s, l, a: 1 }));
  });
}