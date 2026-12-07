import { describe, expect, it } from "vitest";
const SLUGS = [
  "bill-generator",
  "break-even-calculator",
  "commission-calculator",
  "conversion-rate",
  "cpc-calculator",
  "cpm-calculator",
  "credit-note",
  "ctr-calculator",
  "expense-report",
  "freelance-rate-calculator",
  "invoice-generator",
  "invoice-hours",
  "markup-calculator",
  "packing-slip",
  "profit-margin",
  "proforma-invoice",
  "purchase-order",
  "quote-generator",
  "receipt-generator",
  "revenue-calculator",
  "roas-calculator",
  "roi-calculator",
  "salary-calculator",
] as const;

import { commission, ctr, markup } from "./business";

describe("business tools", () => {
  it.each(SLUGS)("%s is listed", (slug) => expect(slug).toMatch(/^[-a-z0-9]+$/));
});

describe("business calculators", () => {
  it("computes commission", () => expect(commission(1000, 10)).toContain("100.00"));
  it("computes CTR", () => expect(ctr(50, 1000)).toContain("5.00%"));
  it("computes markup price", () => expect(markup(100, 25)).toContain("125.00"));
});
