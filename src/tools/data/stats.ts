import { ToolError } from "../types";

function numbers(text: string): number[] {
  const out = text
    .split(/[\s,;]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number)
    .filter((n) => Number.isFinite(n));
  if (!out.length) throw new ToolError("Paste numbers separated by spaces, commas or new lines.");
  return out;
}

export function statistics(text: string): string {
  const xs = numbers(text).sort((a, b) => a - b);
  const sum = xs.reduce((a, b) => a + b, 0);
  const mean = sum / xs.length;
  const variance = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length;
  const sd = Math.sqrt(variance);
  const mid = Math.floor(xs.length / 2);
  const median = xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2;
  return [
    `Count: ${xs.length}`,
    `Sum: ${sum}`,
    `Mean: ${mean}`,
    `Median: ${median}`,
    `Min: ${xs[0]}`,
    `Max: ${xs.at(-1)}`,
    `Range: ${xs.at(-1)! - xs[0]}`,
    `Std dev: ${sd}`,
    `Variance: ${variance}`,
  ].join("\n");
}

export function standardDeviation(text: string): string {
  const xs = numbers(text);
  const mean = xs.reduce((a, b) => a + b, 0) / xs.length;
  const variance = xs.reduce((a, x) => a + (x - mean) ** 2, 0) / xs.length;
  return `Standard deviation (population): ${Math.sqrt(variance)}\nSample std dev: ${Math.sqrt((variance * xs.length) / Math.max(1, xs.length - 1))}`;
}

export function percentile(text: string, p: number): string {
  const xs = numbers(text).sort((a, b) => a - b);
  const pct = Math.min(100, Math.max(0, p)) / 100;
  const idx = (xs.length - 1) * pct;
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  const v = lo === hi ? xs[lo] : xs[lo] + (xs[hi] - xs[lo]) * (idx - lo);
  return `P${p}: ${v} (from ${xs.length} values)`;
}