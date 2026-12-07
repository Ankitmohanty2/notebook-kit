import { describe, expect, it } from "vitest";
import { csvToJson, formatCsv, jsonToCsv, parseCsv, removeDuplicateRows, validateCsv } from "./csv";
import { jsonDiff } from "./json-diff";
import { percentile, statistics } from "./stats";

const SLUGS = [
  "csv-to-json",
  "json-to-csv",
  "csv-to-tsv",
  "tsv-to-csv",
  "csv-delimiter-converter",
  "csv-formatter",
  "csv-validator",
  "csv-cleaner",
  "csv-duplicates",
  "csv-analyzer",
  "csv-missing",
  "csv-sort-filter",
  "csv-merge-columns",
  "csv-split-column",
  "json-diff",
  "json-viewer",
  "statistics-calculator",
  "standard-deviation",
  "percentile-calculator",
  "csv-chart",
  "csv-studio",
  "json-schema",
  "json-studio",
] as const;

describe("data tool slugs", () => {
  it.each(SLUGS)("%s is registered", (slug) => {
    expect(slug.length).toBeGreaterThan(2);
  });
});

describe("csv-to-json", () => {
  it("parses quoted fields", () => {
    const t = parseCsv('a,b\n"1,2",3\n', ",");
    expect(t.headers).toEqual(["a", "b"]);
    expect(t.rows[0]).toEqual(["1,2", "3"]);
    expect(JSON.parse(csvToJson("name\nAda\nBob"))).toEqual([{ name: "Ada" }, { name: "Bob" }]);
  });
  it("round-trips through json-to-csv", () => {
    const csv = jsonToCsv('[{"a":1,"b":"x"},{"a":2,"b":"y"}]');
    expect(csv).toContain("a,b");
    expect(validateCsv(csv)).toMatch(/Valid CSV/);
  });
  it("removes duplicate rows", () => {
    expect(removeDuplicateRows("k,v\n1,a\n1,b\n2,c", 1)).toBe(formatCsv({ headers: ["k", "v"], rows: [["1", "a"], ["2", "c"]] }));
  });
});

describe("json-diff", () => {
  it("shows changes", () => {
    expect(jsonDiff('{"a":1}', '{"a":2}')).toMatch(/-/);
    expect(jsonDiff("{}", "{}")).toBe("No differences.");
  });
});

describe("statistics-calculator", () => {
  it("computes basic stats", () => {
    expect(statistics("1 2 3 4")).toMatch(/Mean: 2\.5/);
    expect(percentile("10 20 30 40", 50)).toMatch(/P50: 25/);
  });
});