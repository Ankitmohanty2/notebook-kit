import { randomInt } from "@/lib/random";
import { ToolError } from "../types";
import { num } from "./math";

const BELOW_20 = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
  "eleven",
  "twelve",
  "thirteen",
  "fourteen",
  "fifteen",
  "sixteen",
  "seventeen",
  "eighteen",
  "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const SCALES = ["", " thousand", " million", " billion", " trillion"];

function wordsUnder1000(n: number): string {
  if (n < 20) return BELOW_20[n];
  if (n < 100) {
    const t = Math.floor(n / 10);
    const r = n % 10;
    return r ? `${TENS[t]}-${BELOW_20[r]}` : TENS[t];
  }
  const h = Math.floor(n / 100);
  const r = n % 100;
  return r ? `${BELOW_20[h]} hundred ${wordsUnder1000(r)}` : `${BELOW_20[h]} hundred`;
}

export function numberToWords(raw: string): string {
  let n = Math.round(num(raw));
  if (n === 0) return "zero";
  if (n < 0) return `minus ${numberToWords(String(-n))}`;
  const parts: string[] = [];
  let scale = 0;
  while (n > 0) {
    const chunk = n % 1000;
    if (chunk) parts.unshift(`${wordsUnder1000(chunk)}${SCALES[scale]}`);
    n = Math.floor(n / 1000);
    scale++;
  }
  return parts.join(" ").replace(/  +/g, " ");
}

export function amountInWords(raw: string, currency = "USD"): string {
  const parts = raw.trim().split(/[\s,]+/);
  const amount = num(parts[0]);
  const whole = Math.floor(Math.abs(amount));
  const cents = Math.round((Math.abs(amount) - whole) * 100);
  const sign = amount < 0 ? "minus " : "";
  const major = numberToWords(String(whole));
  const minor = cents ? ` and ${cents}/100` : "";
  return `${sign}${major}${minor} ${currency}`.trim();
}

const ROMAN: [number, string][] = [
  [1000, "M"],
  [900, "CM"],
  [500, "D"],
  [400, "CD"],
  [100, "C"],
  [90, "XC"],
  [50, "L"],
  [40, "XL"],
  [10, "X"],
  [9, "IX"],
  [5, "V"],
  [4, "IV"],
  [1, "I"],
];

export function toRoman(raw: string): string {
  let n = Math.round(num(raw));
  if (n <= 0 || n > 3999) throw new ToolError("Use an integer from 1 to 3999.");
  let out = "";
  for (const [v, s] of ROMAN) while (n >= v) {
    out += s;
    n -= v;
  }
  return out;
}

export function fromRoman(input: string): string {
  const s = input.trim().toUpperCase();
  const map: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
  let sum = 0;
  for (let i = 0; i < s.length; i++) {
    const v = map[s[i]];
    if (!v) throw new ToolError("Invalid Roman numeral.");
    const next = map[s[i + 1]];
    sum += next && next > v ? -v : v;
  }
  return String(sum);
}

export function romanAuto(input: string): string {
  const t = input.trim();
  if (/^[ivxlcdm]+$/i.test(t)) return fromRoman(t);
  return toRoman(t);
}

export function convertBase(value: string, fromBase: string, toBase: string): string {
  const f = Math.round(num(fromBase, "from base"));
  const t = Math.round(num(toBase, "to base"));
  if (f < 2 || f > 36 || t < 2 || t > 36) throw new ToolError("Bases must be between 2 and 36.");
  const raw = value.trim();
  if (!raw) throw new ToolError("Enter a value.");
  const n = BigInt(parseInt(raw, f));
  if (Number.isNaN(Number(n))) throw new ToolError("Digits are invalid for the source base.");
  return n.toString(t).toUpperCase();
}

export function exponentCalc(base: string, exp: string): string {
  const b = num(base);
  const e = num(exp);
  const v = b ** e;
  if (!Number.isFinite(v)) throw new ToolError("Result is not finite.");
  return String(v);
}

export function logarithm(value: string, base: string): string {
  const v = num(value);
  if (v <= 0) throw new ToolError("Value must be positive.");
  if (base === "e") return String(Math.log(v));
  const b = num(base, "base");
  if (b <= 0 || b === 1) throw new ToolError("Base must be positive and not 1.");
  return String(Math.log(v) / Math.log(b));
}

export function modulo(a: string, b: string): string {
  const divisor = num(b, "divisor");
  if (divisor === 0) throw new ToolError("Divisor cannot be zero.");
  return String(num(a) % divisor);
}

export function fractionOps(lines: string, op: string): string {
  const m = lines.trim().match(/^(\d+)\s*\/\s*(\d+)\s*(?:([+\-*/])\s*(\d+)\s*\/\s*(\d+))?$/);
  if (!m) throw new ToolError("Use format: a/b or a/b + c/d");
  const [, an, ad, operator, bn, bd] = m;
  const a = [Number(an), Number(ad)];
  if (!operator) return `${(a[0] / a[1]).toFixed(8)} (decimal)`;
  const b = [Number(bn), Number(bd)];
  let nume = 0;
  let den = a[1] * b[1];
  switch (operator) {
    case "+":
      nume = a[0] * b[1] + b[0] * a[1];
      break;
    case "-":
      nume = a[0] * b[1] - b[0] * a[1];
      break;
    case "*":
      nume = a[0] * b[0];
      den = a[1] * b[1];
      break;
    case "/":
      nume = a[0] * b[1];
      den = a[1] * b[0];
      break;
    default:
      throw new ToolError("Unknown operator.");
  }
  const g = (x: number, y: number): number => (y === 0 ? Math.abs(x) : g(y, x % y));
  const d = g(nume, den);
  return `${nume / d}/${den / d}`;
}

export function emi(principal: string, annualRate: string, months: string): string {
  return `${loanPayment(principal, annualRate, months)}\n(Equated monthly instalment)`;
}

function loanPayment(principal: string, annualRate: string, months: string): string {
  const P = num(principal);
  const r = num(annualRate) / 100 / 12;
  const n = Math.round(num(months));
  if (r === 0) return `Monthly: ${(P / n).toFixed(2)}`;
  const m = (P * r * (1 + r) ** n) / ((1 + r) ** n - 1);
  return `Monthly: ${m.toFixed(2)}\nTotal interest: ${(m * n - P).toFixed(2)}`;
}

export function mortgage(principal: string, annualRate: string, years: string): string {
  const months = String(Math.round(num(years) * 12));
  return loanPayment(principal, annualRate, months);
}

export function sip(monthly: string, annualReturn: string, years: string): string {
  const P = num(monthly);
  const r = num(annualReturn) / 100 / 12;
  const n = Math.round(num(years) * 12);
  if (r === 0) return `Future value: ${(P * n).toFixed(2)}`;
  const fv = (P * ((1 + r) ** n - 1)) / r * (1 + r);
  return `Invested: ${(P * n).toFixed(2)}\nFuture value: ${fv.toFixed(2)}\nGain: ${(fv - P * n).toFixed(2)}`;
}

export function savingsGoal(goal: string, monthly: string, annualReturn: string): string {
  const g = num(goal);
  const P = num(monthly);
  const r = num(annualReturn) / 100 / 12;
  if (P <= 0) throw new ToolError("Monthly contribution must be positive.");
  if (r === 0) return `Months needed: ${Math.ceil(g / P)}`;
  const months = Math.log(1 + (g * r) / P) / Math.log(1 + r);
  return `About ${Math.ceil(months)} months (${(months / 12).toFixed(1)} years)`;
}

export function inflation(amount: string, rate: string, years: string): string {
  const a = num(amount);
  const f = a * (1 + num(rate) / 100) ** num(years);
  return `Future nominal: ${f.toFixed(2)}\nPurchasing power today: ${(a / (1 + num(rate) / 100) ** num(years)).toFixed(2)}`;
}

export function fuelCost(distanceKm: string, consumption: string, pricePerLiter: string): string {
  const liters = (num(distanceKm) / 100) * num(consumption);
  return `Fuel: ${liters.toFixed(2)} L\nCost: ${(liters * num(pricePerLiter)).toFixed(2)}`;
}

export function electricityCost(kwh: string, rate: string, days: string): string {
  return `Cost: ${(num(kwh) * num(rate) * num(days)).toFixed(2)}`;
}

export function calorieBurn(weightKg: string, met: string, minutes: string): string {
  const kcal = (num(met) * 3.5 * num(weightKg) * num(minutes)) / 200;
  return `≈ ${kcal.toFixed(0)} kcal`;
}

export function unitPrice(total: string, quantity: string): string {
  const q = num(quantity);
  if (q === 0) throw new ToolError("Quantity cannot be zero.");
  return `Unit price: ${(num(total) / q).toFixed(4)}`;
}

export function pace(distanceKm: string, minutes: string): string {
  const d = num(distanceKm);
  if (d <= 0) throw new ToolError("Distance must be positive.");
  const minPerKm = num(minutes) / d;
  const m = Math.floor(minPerKm);
  const s = Math.round((minPerKm - m) * 60);
  return `Pace: ${m}:${String(s).padStart(2, "0")} min/km\nSpeed: ${((d / num(minutes)) * 60).toFixed(2)} km/h`;
}

export function resolutionMegapixels(width: string, height: string): string {
  const px = num(width) * num(height);
  return `${(px / 1e6).toFixed(2)} MP\n${px.toLocaleString()} pixels`;
}

export function durationFromSeconds(totalSec: string): string {
  let s = Math.round(num(totalSec));
  const h = Math.floor(s / 3600);
  s %= 3600;
  const m = Math.floor(s / 60);
  s %= 60;
  return `${h}h ${m}m ${s}s`;
}

export function timeAdd(lines: string): string {
  const [a, b] = lines.split(/\r?\n/).map((l) => l.trim());
  if (!a || !b) throw new ToolError("Two lines: HH:MM:SS each.");
  const parse = (t: string) => {
    const p = t.split(":").map(Number);
    if (p.some((x) => !Number.isFinite(x))) throw new ToolError("Use HH:MM:SS");
    return (p[0] ?? 0) * 3600 + (p[1] ?? 0) * 60 + (p[2] ?? 0);
  };
  const sum = parse(a) + parse(b);
  return durationFromSeconds(String(sum));
}

export function unixTimestamp(input: string, mode: string): string {
  if (mode === "to-date") {
    const ms = num(input) * (input.trim().length > 10 ? 1 : 1000);
    return new Date(ms).toISOString();
  }
  const d = new Date(input.trim());
  if (Number.isNaN(d.getTime())) throw new ToolError("Enter a date/time.");
  return String(Math.floor(d.getTime() / 1000));
}

export function timezoneConvert(dateStr: string, tz: string): string {
  const d = new Date(dateStr.trim());
  if (Number.isNaN(d.getTime())) throw new ToolError("Enter a date/time.");
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone: tz, dateStyle: "full", timeStyle: "long" }).format(d);
  } catch {
    throw new ToolError("Unknown IANA timezone, e.g. America/New_York.");
  }
}

export function worldClock(tzList: string): string {
  const zones = tzList
    .split(/\r?\n/)
    .map((z) => z.trim())
    .filter(Boolean);
  if (!zones.length) throw new ToolError("One timezone per line (IANA names).");
  const now = new Date();
  return zones
    .map((tz) => {
      try {
        const t = new Intl.DateTimeFormat("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false }).format(now);
        return `${tz}: ${t}`;
      } catch {
        return `${tz}: invalid`;
      }
    })
    .join("\n");
}

export function ean13(digits: string): string {
  const d = digits.replace(/\D/g, "");
  const body = d.length === 12 ? d : d.slice(0, 12);
  if (body.length !== 12) throw new ToolError("Enter 12 digits (checksum is added).");
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(body[i]) * (i % 2 === 0 ? 1 : 3);
  const check = (10 - (sum % 10)) % 10;
  return body + check;
}

export function upcA(digits: string): string {
  const body = digits.replace(/\D/g, "").slice(0, 11);
  if (body.length !== 11) throw new ToolError("Enter 11 digits (checksum added).");
  let sum = 0;
  for (let i = 0; i < 11; i++) sum += Number(body[i]) * (i % 2 === 0 ? 3 : 1);
  const check = (10 - (sum % 10)) % 10;
  return body + check;
}

export function barcode128Approx(text: string): string {
  if (!text.trim()) throw new ToolError("Enter text to encode.");
  return `CODE128 payload (render via QR tool or download): ${text.trim()}\nUse EAN/UPC tools for retail barcodes with check digits.`;
}

export function diceRoll(expr: string): string {
  const m = expr.trim().match(/^(\d*)d(\d+)([+-]\d+)?$/i);
  if (!m) throw new ToolError("Use like 2d6 or 1d20+3");
  const count = Math.min(100, Math.max(1, Number(m[1] || 1)));
  const sides = Math.round(Number(m[2]));
  if (sides < 2) throw new ToolError("Dice need at least 2 sides.");
  const mod = m[3] ? Number(m[3]) : 0;
  const rolls = Array.from({ length: count }, () => randomInt(sides) + 1);
  const sum = rolls.reduce((a, b) => a + b, 0) + mod;
  return `Rolls: ${rolls.join(", ")}\nTotal: ${sum}`;
}

export function randomColor(): string {
  const hex = `#${randomInt(0xffffff).toString(16).padStart(6, "0")}`;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `${hex}\nrgb(${r}, ${g}, ${b})`;
}

const FIRST = ["Alex", "Jordan", "Sam", "Riley", "Casey", "Morgan", "Quinn", "Avery", "Skyler", "Drew"];
const LAST = ["Lee", "Patel", "Garcia", "Kim", "Nguyen", "Smith", "Brown", "Khan", "Ali", "Chen"];

export function randomName(): string {
  return `${FIRST[randomInt(FIRST.length)]} ${LAST[randomInt(LAST.length)]}`;
}

export function scientificEval(expr: string): string {
  const sanitized = expr.replace(/\s+/g, "");
  if (!/^[\d+\-*/().^%,eE]+$/.test(sanitized)) throw new ToolError("Only numbers and + - * / ^ ( ) allowed.");
  const js = sanitized.replace(/\^/g, "**").replace(/%/g, "/100*");
  // eslint-disable-next-line no-new-func
  const v = Function(`"use strict"; return (${js});`)();
  if (typeof v !== "number" || !Number.isFinite(v)) throw new ToolError("Could not evaluate.");
  return String(v);
}

export function vcardQrPayload(lines: string): string {
  const [name, phone, email] = lines.split(/\r?\n/).map((l) => l.trim());
  if (!name) throw new ToolError("Line 1: full name.");
  return ["BEGIN:VCARD", "VERSION:3.0", `FN:${name}`, phone ? `TEL:${phone}` : "", email ? `EMAIL:${email}` : "", "END:VCARD"]
    .filter(Boolean)
    .join("\n");
}

export function wifiQrPayload(lines: string): string {
  const [ssid, password, security = "WPA"] = lines.split(/\r?\n/).map((l) => l.trim());
  if (!ssid) throw new ToolError("Line 1: Wi‑Fi name (SSID).");
  return `WIFI:T:${security};S:${ssid};P:${password ?? ""};;`;
}