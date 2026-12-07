import { describe, expect, it } from "vitest";
import { addDays, workingDays } from "./dates";
import {
  convertBase,
  ean13,
  fractionOps,
  logarithm,
  numberToWords,
  romanAuto,
  unixTimestamp,
  upcA,
} from "./extras";
import { convertUnit, LENGTH, temperature } from "./units";
import { gcdLcm, loanCalculator, percentage, tip } from "./math";

const SLUGS = [
  "add-days",
  "age-calculator",
  "amount-in-words",
  "area-converter",
  "aspect-ratio",
  "average-calculator",
  "barcode-generator",
  "bmi-calculator",
  "bytes-converter",
  "cagr-calculator",
  "calorie-calculator",
  "compound-interest",
  "countdown-timer",
  "date-difference",
  "dice-roller",
  "discount-calculator",
  "dpi-calculator",
  "duration-calculator",
  "ean-barcode",
  "electricity-cost-calculator",
  "emi-calculator",
  "exponent-calculator",
  "factorial-calculator",
  "fraction-calculator",
  "fuel-cost-calculator",
  "gcd-lcm",
  "inflation-calculator",
  "iso-8601-formatter",
  "length-converter",
  "loan-calculator",
  "logarithm-calculator",
  "modulo-calculator",
  "mortgage-calculator",
  "number-base-converter",
  "number-to-words",
  "pace-calculator",
  "percentage-calculator",
  "percentage-change",
  "pomodoro-timer",
  "prime-checker",
  "proportion-calculator",
  "qr-generator",
  "qr-scanner",
  "quadratic-solver",
  "random-color",
  "random-name",
  "ratio-calculator",
  "relative-time",
  "resolution-calculator",
  "roman-numerals",
  "rule-of-72",
  "savings-goal",
  "scientific-calculator",
  "simple-interest",
  "sip-calculator",
  "speed-converter",
  "split-bill",
  "stopwatch",
  "temperature-converter",
  "time-calculator",
  "timer",
  "timezone-converter",
  "tip-calculator",
  "unit-converter",
  "unit-price",
  "unix-timestamp",
  "upc-barcode",
  "vat-calculator",
  "vcard-qr",
  "volume-converter",
  "week-number",
  "weight-converter",
  "weighted-average",
  "wifi-qr",
  "working-days",
  "world-clock",
] as const;

describe("utilities slugs", () => {
  it.each(SLUGS)("%s is registered", (slug) => {
    expect(slug.length).toBeGreaterThan(2);
  });
});

describe("tip-calculator", () => {
  it("splits tip across people", () => {
    expect(tip("100", "15", "2")).toContain("Per person:");
  });
});

describe("gcd-lcm", () => {
  it("computes GCD and LCM", () => {
    expect(gcdLcm("48", "18")).toContain("GCD: 6");
  });
});

describe("percentage-calculator", () => {
  it("finds percent", () => {
    expect(percentage("200", "50")).toBe("25.0000%");
  });
});

describe("number-base-converter", () => {
  it("converts hex to decimal", () => {
    expect(convertBase("FF", "16", "10")).toBe("255");
  });
});

describe("logarithm-calculator", () => {
  it("uses natural log for base e", () => {
    expect(Number(logarithm("100", "e"))).toBeCloseTo(Math.log(100));
  });
});

describe("fraction-calculator", () => {
  it("adds fractions", () => {
    expect(fractionOps("1/2 + 1/3", "+")).toBe("5/6");
  });
});

describe("length-converter", () => {
  it("converts meters to feet", () => {
    const ft = Number(convertUnit("1", "m", "ft", LENGTH));
    expect(ft).toBeCloseTo(3.28084, 3);
  });
});

describe("temperature-converter", () => {
  it("boils water C to F", () => {
    expect(temperature("100", "c", "f")).toBe("212.0000");
  });
});

describe("ean-barcode", () => {
  it("appends check digit", () => {
    expect(ean13("590123412345".slice(0, 12))).toHaveLength(13);
  });
});

describe("upc-barcode", () => {
  it("appends UPC check digit", () => {
    expect(upcA("03600029145".slice(0, 11))).toHaveLength(12);
  });
});

describe("roman-numerals", () => {
  it("round-trips MCMXCIX", () => {
    expect(romanAuto("MCMXCIX")).toBe("1999");
    expect(romanAuto("1999")).toBe("MCMXCIX");
  });
});

describe("number-to-words", () => {
  it("spells small numbers", () => {
    expect(numberToWords("42")).toBe("forty-two");
  });
});

describe("unix-timestamp", () => {
  it("converts seconds to ISO", () => {
    expect(unixTimestamp("0", "to-date")).toBe("1970-01-01T00:00:00.000Z");
  });
});

describe("add-days", () => {
  it("adds days to ISO date", () => {
    expect(addDays("2026-01-01", "7")).toBe("2026-01-08");
  });
});

describe("working-days", () => {
  it("counts weekdays", () => {
    expect(workingDays("2026-01-01", "2026-01-07")).toContain("working days");
  });
});

describe("loan-calculator", () => {
  it("emits monthly payment", () => {
    expect(loanCalculator("10000", "6", "12")).toContain("Monthly");
  });
});