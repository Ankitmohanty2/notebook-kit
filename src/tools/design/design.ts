import { parseHex } from "./colors";

export function hexToRgb(hex: string) {
  const { r, g, b } = parseHex(hex);
  return { r, g, b };
}

export function contrastRatio(fg: string, bg: string) {
  const lum = (hex: string) => {
    const { r, g, b } = hexToRgb(hex);
    const f = (c: number) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const L1 = lum(fg);
  const L2 = lum(bg);
  const hi = Math.max(L1, L2);
  const lo = Math.min(L1, L2);
  return ((hi + 0.05) / (lo + 0.05)).toFixed(2);
}

export function gradientCss(kind: string, c1: string, c2: string) {
  if (kind === "mesh")
    return `background:\n  radial-gradient(at 20% 20%, ${c1} 0, transparent 50%),\n  radial-gradient(at 80% 30%, ${c2} 0, transparent 50%),\n  radial-gradient(at 50% 80%, ${c1}99 0, transparent 50%);`;
  return `background: linear-gradient(135deg, ${c1}, ${c2});`;
}

export function pxToRem(px: number, base = 16) {
  return `${(px / base).toFixed(4).replace(/\.?0+$/, "")}rem`;
}

export function clampFont(min: number, pref: number, max: number) {
  return `clamp(${min}px, ${pref}vw, ${max}px)`;
}

export function typeScale(base: number, ratio: number, steps: number) {
  return Array.from({ length: steps }, (_, i) => `${base * ratio ** i}px`).join("\n");
}

export function boxShadow(layers: number) {
  return Array.from({ length: layers }, (_, i) => `0 ${(i + 1) * 2}px ${(i + 1) * 4}px rgba(0,0,0,${0.15 - i * 0.02})`).join(", ");
}

export function cssNoise() {
  return `background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.15'/%3E%3C/svg%3E");`;
}

export function goldenSplit(value: number) {
  const phi = (1 + Math.sqrt(5)) / 2;
  return `${(value / phi).toFixed(2)}px : ${value}px (≈1:φ)`;
}