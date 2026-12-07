"use client";

import { generatorTool } from "../shared/generator-tool";
import { textTool } from "../shared/text-tool";
import type { ToolComponent } from "../types";
import {
  addDays,
  age,
  dateDifference,
  iso8601,
  relativeTime,
  weekNumber,
  workingDays,
} from "./dates";
import {
  amountInWords,
  barcode128Approx,
  calorieBurn,
  convertBase,
  diceRoll,
  durationFromSeconds,
  ean13,
  electricityCost,
  emi,
  exponentCalc,
  fractionOps,
  fuelCost,
  inflation,
  logarithm,
  modulo,
  mortgage,
  numberToWords,
  pace,
  randomColor,
  randomName,
  resolutionMegapixels,
  romanAuto,
  savingsGoal,
  scientificEval,
  sip,
  timeAdd,
  timezoneConvert,
  unixTimestamp,
  unitPrice,
  upcA,
  worldClock,
} from "./extras";
import {
  CountdownDateTool,
  PomodoroTool,
  QrScannerTool,
  StopwatchTool,
  TimerTool,
} from "./interactive";
import {
  AREA,
  LENGTH,
  SPEED,
  VOLUME,
  WEIGHT,
  aspectRatio,
  bytesConvert,
  convertUnit,
  dpi,
  temperature,
} from "./units";
import {
  average,
  bmi,
  cagr,
  compoundPrincipal,
  discount,
  factorial,
  gcdLcm,
  isPrime,
  loanCalculator,
  percentage,
  percentageChange,
  percentageOf,
  proportion,
  quadratic,
  ratio,
  ruleOf72,
  simpleInterest,
  splitBill,
  tip,
  vatAdd,
  vatExtract,
  weightedAverage,
} from "./math";
import { makeQrTool } from "./qr-panel";

const lines = (input: string) => input.split(/\r?\n/).map((l) => l.trim());
const unitChoices = (table: Record<string, number>) =>
  Object.keys(table).map((value) => ({ value, label: value }));

const unitTool = (table: Record<string, number>, sample: string) =>
  textTool<{ from: string; to: string }>({
    run: (input, o) => convertUnit(input.trim(), o.from, o.to, table),
    sample,
    options: [
      { type: "select", key: "from", label: "From", default: Object.keys(table)[0], choices: unitChoices(table) },
      { type: "select", key: "to", label: "To", default: Object.keys(table)[1] ?? Object.keys(table)[0], choices: unitChoices(table) },
    ],
  });

export const UTIL_TOOLS: Record<string, ToolComponent> = {
  "add-days": textTool<{ days: number }>({
    run: (input, o) => addDays(input.trim(), String(o.days)),
    sample: "2026-12-07",
    options: [{ type: "number", key: "days", label: "Days to add (negative subtracts)", default: 7, step: 1 }],
  }),
  "age-calculator": textTool({ run: (i) => age(i), sample: "1990-06-15" }),
  "amount-in-words": textTool<{ currency: string }>({
    run: (i, o) => amountInWords(i, o.currency),
    sample: "1234.56",
    options: [{ type: "text", key: "currency", label: "Currency code", default: "USD" }],
  }),
  "area-converter": unitTool(AREA, "1"),
  "aspect-ratio": textTool({ run: (i) => aspectRatio(...(lines(i) as [string, string])), sample: "1920\n1080", placeholder: "width\nheight" }),
  "average-calculator": textTool({ run: average, sample: "10, 20, 30, 40" }),
  "barcode-generator": textTool({ run: barcode128Approx, sample: "HELLO-123" }),
  "bmi-calculator": textTool({ run: (i) => bmi(...(lines(i) as [string, string])), sample: "70\n175", placeholder: "kg\nheight cm" }),
  "bytes-converter": textTool<{ from: string; to: string }>({
    run: (input, o) => bytesConvert(input.trim(), o.from, o.to),
    sample: "1048576",
    options: [
      { type: "select", key: "from", label: "From", default: "MB", choices: ["B", "KB", "MB", "GB", "TB"].map((v) => ({ value: v, label: v })) },
      { type: "select", key: "to", label: "To", default: "KB", choices: ["B", "KB", "MB", "GB", "TB"].map((v) => ({ value: v, label: v })) },
    ],
  }),
  "cagr-calculator": textTool({ run: (i) => cagr(...(lines(i) as [string, string, string])), sample: "1000\n2000\n5" }),
  "calorie-calculator": textTool({ run: (i) => calorieBurn(...(lines(i) as [string, string, string])), sample: "70\n6\n30", placeholder: "kg\nMET\nminutes" }),
  "compound-interest": textTool({ run: (i) => compoundPrincipal(...(lines(i) as [string, string, string, string])), sample: "10000\n5\n10\n12" }),
  "countdown-timer": CountdownDateTool,
  "date-difference": textTool({ run: (i) => dateDifference(...(lines(i) as [string, string])), sample: "2026-01-01\n2026-12-31" }),
  "dice-roller": textTool({ run: diceRoll, sample: "2d6+1", rerunLabel: "Roll again" }),
  "discount-calculator": textTool({ run: (i) => discount(...(lines(i) as [string, string])), sample: "100\n15" }),
  "dpi-calculator": textTool({ run: (i) => dpi(...(lines(i) as [string, string])), sample: "1920\n6" }),
  "duration-calculator": textTool({ run: durationFromSeconds, sample: "3661" }),
  "ean-barcode": textTool({ run: ean13, sample: "590123412345" }),
  "electricity-cost-calculator": textTool({ run: (i) => electricityCost(...(lines(i) as [string, string, string])), sample: "1.5\n0.12\n30" }),
  "emi-calculator": textTool({ run: (i) => emi(...(lines(i) as [string, string, string])), sample: "200000\n8.5\n60" }),
  "exponent-calculator": textTool({ run: (i) => exponentCalc(...(lines(i) as [string, string])), sample: "2\n10" }),
  "factorial-calculator": textTool({ run: factorial, sample: "10" }),
  "fraction-calculator": textTool<{ op: string }>({
    run: (i, o) => {
      const L = lines(i);
      const expr =
        L.length >= 2 && /^\d+\s*\/\s*\d+$/.test(L[0]) && /^\d+\s*\/\s*\d+$/.test(L[1])
          ? `${L[0]} ${o.op} ${L[1]}`
          : i.replace(/\r?\n/g, " ").replace(/\s+/g, " ").trim();
      return fractionOps(expr, o.op);
    },
    sample: "3/4 + 2/3",
    options: [
      { type: "select", key: "op", label: "Operator (if not in text)", default: "+", choices: ["+", "-", "*", "/"].map((v) => ({ value: v, label: v })) },
    ],
  }),
  "fuel-cost-calculator": textTool({ run: (i) => fuelCost(...(lines(i) as [string, string, string])), sample: "120\n7.5\n1.45" }),
  "gcd-lcm": textTool({ run: (i) => gcdLcm(...(lines(i) as [string, string])), sample: "48\n18" }),
  "inflation-calculator": textTool({ run: (i) => inflation(...(lines(i) as [string, string, string])), sample: "1000\n3\n10" }),
  "iso-8601-formatter": textTool({ run: iso8601, sample: "Dec 7, 2026 12:00:00" }),
  "length-converter": unitTool(LENGTH, "1"),
  "loan-calculator": textTool({ run: (i) => loanCalculator(...(lines(i) as [string, string, string])), sample: "10000\n6\n36" }),
  "logarithm-calculator": textTool<{ base: string }>({
    run: (i, o) => logarithm(i.trim(), o.base),
    sample: "100",
    options: [{ type: "select", key: "base", label: "Base", default: "10", choices: ["10", "2", "e"].map((v) => ({ value: v, label: v === "e" ? "e (natural)" : v })) }],
  }),
  "modulo-calculator": textTool({ run: (i) => modulo(...(lines(i) as [string, string])), sample: "17\n5" }),
  "mortgage-calculator": textTool({ run: (i) => mortgage(...(lines(i) as [string, string, string])), sample: "300000\n6.5\n30" }),
  "number-base-converter": textTool<{ from: number; to: number }>({
    run: (input, o) => convertBase(input.trim(), String(o.from), String(o.to)),
    sample: "FF",
    options: [
      { type: "number", key: "from", label: "From base", default: 16, min: 2, max: 36 },
      { type: "number", key: "to", label: "To base", default: 10, min: 2, max: 36 },
    ],
  }),
  "number-to-words": textTool({ run: numberToWords, sample: "1234567" }),
  "pace-calculator": textTool({ run: (i) => pace(...(lines(i) as [string, string])), sample: "5\n25" }),
  "percentage-calculator": textTool<{ mode: string }>({
    run: (i, o) => {
      const [a, b] = lines(i);
      return o.mode === "of" ? percentageOf(a, b) : percentage(a, b);
    },
    sample: "200\n25",
    options: [
      { type: "select", key: "mode", label: "Mode", default: "percent", choices: [
        { value: "percent", label: "What % is B of A?" },
        { value: "of", label: "B% of A" },
      ] },
    ],
  }),
  "percentage-change": textTool({ run: (i) => percentageChange(...(lines(i) as [string, string])), sample: "100\n120" }),
  "pomodoro-timer": PomodoroTool,
  "prime-checker": textTool({ run: isPrime, sample: "97" }),
  "proportion-calculator": textTool({ run: (i) => proportion(...(lines(i) as [string, string])), sample: "25\n200" }),
  "qr-generator": makeQrTool("text", { input: "https://example.com" }),
  "qr-scanner": QrScannerTool,
  "quadratic-solver": textTool({ run: (i) => quadratic(...(lines(i) as [string, string, string])), sample: "1\n-3\n2" }),
  "random-color": generatorTool({
    noun: "colors",
    generate: () => ({ items: [randomColor()] }),
    options: [],
  }),
  "random-name": generatorTool({
    noun: "names",
    generate: () => ({ items: [randomName()] }),
    options: [],
  }),
  "ratio-calculator": textTool({ run: (i) => ratio(...(lines(i) as [string, string, string])), sample: "2\n3\n100" }),
  "relative-time": textTool({ run: relativeTime, sample: "2030-01-01T00:00:00.000Z" }),
  "resolution-calculator": textTool({ run: (i) => resolutionMegapixels(...(lines(i) as [string, string])), sample: "3840\n2160" }),
  "roman-numerals": textTool({ run: romanAuto, sample: "MCMXCIX" }),
  "rule-of-72": textTool({ run: ruleOf72, sample: "8" }),
  "savings-goal": textTool({ run: (i) => savingsGoal(...(lines(i) as [string, string, string])), sample: "50000\n500\n7" }),
  "scientific-calculator": textTool({ run: scientificEval, sample: "(2+3)*4^2" }),
  "simple-interest": textTool({ run: (i) => simpleInterest(...(lines(i) as [string, string, string])), sample: "1000\n5\n3" }),
  "sip-calculator": textTool({ run: (i) => sip(...(lines(i) as [string, string, string])), sample: "500\n12\n10" }),
  "speed-converter": unitTool(SPEED, "60"),
  "split-bill": textTool({ run: (i) => splitBill(...(lines(i) as [string, string])), sample: "86.50\n4" }),
  "stopwatch": StopwatchTool,
  "temperature-converter": textTool<{ from: string; to: string }>({
    run: (input, o) => temperature(input.trim(), o.from, o.to),
    sample: "100",
    options: [
      { type: "select", key: "from", label: "From", default: "c", choices: ["c", "f", "k"].map((v) => ({ value: v, label: v.toUpperCase() })) },
      { type: "select", key: "to", label: "To", default: "f", choices: ["c", "f", "k"].map((v) => ({ value: v, label: v.toUpperCase() })) },
    ],
  }),
  "time-calculator": textTool({ run: timeAdd, sample: "01:15:00\n00:50:30" }),
  "timer": TimerTool,
  "timezone-converter": textTool<{ tz: string }>({
    run: (i, o) => timezoneConvert(i.trim(), o.tz),
    sample: "2026-12-07T12:00:00.000Z",
    options: [{ type: "text", key: "tz", label: "IANA timezone", default: "America/New_York" }],
  }),
  "tip-calculator": textTool({ run: (i) => tip(...(lines(i) as [string, string, string])), sample: "84.50\n18\n3" }),
  "unit-converter": textTool<{ family: string; from: string; to: string }>({
    run: (input, o) => {
      const t = o.family === "weight" ? WEIGHT : o.family === "area" ? AREA : o.family === "volume" ? VOLUME : o.family === "speed" ? SPEED : LENGTH;
      return convertUnit(input.trim(), o.from, o.to, t);
    },
    sample: "1",
    options: [
      { type: "select", key: "family", label: "Quantity", default: "length", choices: [
        { value: "length", label: "Length" },
        { value: "weight", label: "Weight" },
        { value: "area", label: "Area" },
        { value: "volume", label: "Volume" },
        { value: "speed", label: "Speed" },
      ] },
      { type: "select", key: "from", label: "From", default: "m", choices: unitChoices(LENGTH) },
      { type: "select", key: "to", label: "To", default: "ft", choices: unitChoices(LENGTH) },
    ],
  }),
  "unit-price": textTool({ run: (i) => unitPrice(...(lines(i) as [string, string])), sample: "9.99\n6" }),
  "unix-timestamp": textTool<{ mode: string }>({
    run: (i, o) => unixTimestamp(i.trim(), o.mode),
    sample: String(Math.floor(Date.now() / 1000)),
    options: [
      { type: "select", key: "mode", label: "Direction", default: "to-date", choices: [
        { value: "to-date", label: "Unix → ISO date" },
        { value: "from-date", label: "Date → Unix seconds" },
      ] },
    ],
  }),
  "upc-barcode": textTool({ run: upcA, sample: "03600029145" }),
  "vat-calculator": textTool<{ mode: string }>({
    run: (i, o) => {
      const [a, b] = lines(i);
      return o.mode === "extract" ? vatExtract(a, b) : vatAdd(a, b);
    },
    sample: "100\n20",
    options: [
      { type: "select", key: "mode", label: "Mode", default: "add", choices: [
        { value: "add", label: "Add VAT to net" },
        { value: "extract", label: "Extract VAT from gross" },
      ] },
    ],
  }),
  "vcard-qr": makeQrTool("vcard", { input: "Jane Doe\n+1 555 0100\njane@example.com" }),
  "volume-converter": unitTool(VOLUME, "1"),
  "week-number": textTool({ run: weekNumber, sample: "2026-12-07" }),
  "weight-converter": unitTool(WEIGHT, "1"),
  "weighted-average": textTool({ run: weightedAverage, sample: "90, 0.3\n80, 0.7" }),
  "wifi-qr": makeQrTool("wifi", { input: "GuestWiFi\nhunter2\nWPA" }),
  "working-days": textTool({ run: (i) => workingDays(...(lines(i) as [string, string])), sample: "2026-01-01\n2026-03-01" }),
  "world-clock": textTool({
    run: worldClock,
    sample: "UTC\nAmerica/Los_Angeles\nEurope/London\nAsia/Tokyo",
    placeholder: "One IANA timezone per line",
  }),
};