import { ToolError } from "../types";
import { num } from "./math";

type Table = Record<string, number>;

const BASE = (units: Table) => units;

export const LENGTH = BASE({ mm: 0.001, cm: 0.01, m: 1, km: 1000, in: 0.0254, ft: 0.3048, yd: 0.9144, mi: 1609.344 });
export const WEIGHT = BASE({ mg: 1e-6, g: 0.001, kg: 1, oz: 0.0283495, lb: 0.453592, t: 1000 });
export const AREA = BASE({ sqm: 1, sqft: 0.092903, acre: 4046.86, ha: 10000 });
export const VOLUME = BASE({ ml: 1e-6, l: 0.001, gal: 0.00378541, floz: 2.95735e-5, cup: 0.000236588 });
export const SPEED = BASE({ mps: 1, kph: 1 / 3.6, mph: 0.44704, knot: 0.514444 });
export const TEMP_UNITS = ["c", "f", "k"] as const;

export function convertUnit(value: string, from: string, to: string, table: Table): string {
  const v = num(value);
  const f = from.toLowerCase();
  const t = to.toLowerCase();
  const fv = table[f];
  const tv = table[t];
  if (fv === undefined || tv === undefined) throw new ToolError("Unknown unit.");
  return String((v * fv) / tv);
}

export function temperature(value: string, from: string, to: string): string {
  const v = num(value);
  const f = from.toLowerCase()[0] as "c" | "f" | "k";
  const t = to.toLowerCase()[0] as "c" | "f" | "k";
  const toC = f === "c" ? v : f === "f" ? ((v - 32) * 5) / 9 : v - 273.15;
  const out = t === "c" ? toC : t === "f" ? (toC * 9) / 5 + 32 : toC + 273.15;
  return out.toFixed(4);
}

export function bytesConvert(value: string, from: string, to: string): string {
  const u = from.toUpperCase().replace("B", "");
  const v = num(value);
  const mult: Record<string, number> = { B: 1, KB: 1024, MB: 1024 ** 2, GB: 1024 ** 3, TB: 1024 ** 4 };
  const tu = to.toUpperCase().replace("B", "");
  const bytes = v * (mult[u] ?? mult.KB);
  return (bytes / (mult[tu] ?? mult.MB)).toFixed(4);
}

export function aspectRatio(w: string, h: string): string {
  const W = num(w);
  const H = num(h);
  const g = (a: number, b: number): number => (b === 0 ? a : g(b, a % b));
  const d = g(Math.round(W * 1000), Math.round(H * 1000));
  return `Ratio ${Math.round((W / d) * 1000) / 1000}:${Math.round((H / d) * 1000) / 1000}\nDecimal: ${(W / H).toFixed(6)}`;
}

export function dpi(px: string, inches: string): string {
  return `DPI: ${(num(px) / num(inches)).toFixed(2)}`;
}