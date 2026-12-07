import { ToolError } from "../types";

export const num = (s: string, name = "value") => {
  const n = Number(s.trim());
  if (!Number.isFinite(n)) throw new ToolError(`Enter a valid number for ${name}.`);
  return n;
};

export const pct = (part: number, whole: number) => (whole === 0 ? 0 : (part / whole) * 100);

export function percentage(whole: string, part: string): string {
  const w = num(whole, "whole");
  const p = num(part, "part");
  return `${pct(p, w).toFixed(4)}%`;
}

export function percentageOf(value: string, percent: string): string {
  return String((num(value) * num(percent)) / 100);
}

export function percentageChange(before: string, after: string): string {
  const b = num(before, "before");
  const a = num(after, "after");
  if (b === 0) throw new ToolError("“Before” cannot be zero.");
  return `${(((a - b) / Math.abs(b)) * 100).toFixed(4)}%`;
}

export function tip(total: string, percent: string, people: string): string {
  const t = num(total);
  const tipAmt = (t * num(percent)) / 100;
  const n = Math.max(1, Math.round(num(people, "people")));
  return `Tip: ${tipAmt.toFixed(2)}\nTotal with tip: ${(t + tipAmt).toFixed(2)}\nPer person: ${((t + tipAmt) / n).toFixed(2)}`;
}

export function splitBill(total: string, people: string): string {
  const n = Math.max(1, Math.round(num(people)));
  return `Each pays: ${(num(total) / n).toFixed(2)}`;
}

export function discount(price: string, percent: string): string {
  const p = num(price);
  const d = (p * num(percent)) / 100;
  return `Discount: ${d.toFixed(2)}\nSale price: ${(p - d).toFixed(2)}`;
}

export function vatAdd(net: string, rate: string): string {
  const n = num(net);
  const v = (n * num(rate)) / 100;
  return `VAT: ${v.toFixed(2)}\nGross: ${(n + v).toFixed(2)}`;
}

export function vatExtract(gross: string, rate: string): string {
  const g = num(gross);
  const r = num(rate) / 100;
  const net = g / (1 + r);
  return `Net: ${net.toFixed(2)}\nVAT: ${(g - net).toFixed(2)}`;
}

export function compoundPrincipal(p: string, rate: string, years: string, n: string): string {
  const A = num(p) * (1 + num(rate) / 100 / Math.max(1, num(n, "compounds per year"))) ** (Math.max(1, num(n, "compounds per year")) * num(years));
  return `Final amount: ${A.toFixed(2)}\nInterest: ${(A - num(p)).toFixed(2)}`;
}

export function simpleInterest(p: string, rate: string, years: string): string {
  const I = (num(p) * num(rate) * num(years)) / 100;
  return `Interest: ${I.toFixed(2)}\nTotal: ${(num(p) + I).toFixed(2)}`;
}

export function loanCalculator(principal: string, annualRate: string, months: string): string {
  const P = num(principal);
  const r = num(annualRate) / 100 / 12;
  const n = Math.round(num(months));
  if (r === 0) return `Monthly payment: ${(P / n).toFixed(2)}`;
  const m = (P * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  return `Monthly payment: ${m.toFixed(2)}\nTotal paid: ${(m * n).toFixed(2)}`;
}

export function bmi(weightKg: string, heightCm: string): string {
  const h = num(heightCm) / 100;
  const b = num(weightKg) / (h * h);
  const band = b < 18.5 ? "Underweight" : b < 25 ? "Normal" : b < 30 ? "Overweight" : "Obese";
  return `BMI: ${b.toFixed(1)} (${band})`;
}

export function gcd(a: string, b: string): number {
  let x = Math.abs(Math.round(num(a)));
  let y = Math.abs(Math.round(num(b)));
  while (y) [x, y] = [y, x % y];
  return x;
}

export function gcdLcm(a: string, b: string): string {
  const g = gcd(a, b);
  const absA = Math.abs(Math.round(num(a)));
  const absB = Math.abs(Math.round(num(b)));
  const lcm = absA && absB ? (absA / g) * absB : 0;
  return `GCD: ${g}\nLCM: ${lcm}`;
}

export function isPrime(n: string): string {
  const p = Math.round(num(n));
  if (p < 2) return "Not prime";
  for (let i = 2; i * i <= p; i++) if (p % i === 0) return "Not prime";
  return "Prime";
}

export function factorial(n: string): string {
  const x = Math.round(num(n));
  if (x < 0 || x > 170) throw new ToolError("Use an integer from 0 to 170.");
  let f = 1;
  for (let i = 2; i <= x; i++) f *= i;
  return String(f);
}

export function quadratic(a: string, b: string, c: string): string {
  const A = num(a, "a");
  const B = num(b, "b");
  const C = num(c, "c");
  if (A === 0) throw new ToolError("a cannot be zero.");
  const d = B * B - 4 * A * C;
  if (d < 0) return "No real roots.";
  const s = Math.sqrt(d);
  return `x₁ = ${((-B + s) / (2 * A)).toFixed(6)}\nx₂ = ${((-B - s) / (2 * A)).toFixed(6)}`;
}

export function ruleOf72(rate: string): string {
  return `Years to double ≈ ${(72 / num(rate)).toFixed(2)} at ${num(rate)}% per year`;
}

export function cagr(start: string, end: string, years: string): string {
  const s = num(start);
  const e = num(end);
  const y = num(years);
  if (s <= 0 || y <= 0) throw new ToolError("Start and years must be positive.");
  return `CAGR: ${((e / s) ** (1 / y) - 1) * 100}%`;
}

export function weightedAverage(lines: string): string {
  const rows = lines
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => l.split(/[,;\s]+/).map(Number));
  if (!rows.length) throw new ToolError("One value,weight pair per line.");
  let sum = 0;
  let w = 0;
  for (const [v, wt = 1] of rows) {
    if (!Number.isFinite(v) || !Number.isFinite(wt)) throw new ToolError("Each line needs numbers: value weight");
    sum += v * wt;
    w += wt;
  }
  return `Weighted average: ${(sum / w).toFixed(6)}`;
}

export function average(nums: string): string {
  const xs = nums.split(/[\s,;]+/).map(Number).filter(Number.isFinite);
  if (!xs.length) throw new ToolError("Enter numbers separated by spaces or commas.");
  return `Average: ${(xs.reduce((a, b) => a + b, 0) / xs.length).toFixed(6)}`;
}

export function ratio(a: string, b: string, total: string): string {
  const sum = num(a) + num(b);
  if (sum === 0) throw new ToolError("Ratio parts cannot both be zero.");
  const t = num(total, "total");
  return `Part A: ${((num(a) / sum) * t).toFixed(4)}\nPart B: ${((num(b) / sum) * t).toFixed(4)}`;
}

export function proportion(part: string, whole: string): string {
  const w = num(whole);
  if (w === 0) throw new ToolError("Whole cannot be zero.");
  return `${((num(part) / w) * 100).toFixed(4)}%`;
}