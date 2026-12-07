import { textEntry, type ManifestEntry } from "../manifest-helpers";

const TEST = "data/data.test.ts";

const data = (description: string, extra: Partial<ManifestEntry> = {}): ManifestEntry => ({
  ...textEntry(TEST, description, {
    accepts: ["csv", "text"],
    outputs: ["csv", "json", "text"],
    ...extra,
  }),
});

export const DATA_MANIFEST: Record<string, ManifestEntry> = {
  "csv-to-json": data("Turn a CSV table into a JSON array of objects.", { accepts: ["csv", "json"], outputs: ["json"] }),
  "json-to-csv": data("Turn a JSON array of objects into CSV.", { accepts: ["json"], outputs: ["csv"] }),
  "csv-to-tsv": data("Change commas to tabs.", { outputs: ["csv"] }),
  "tsv-to-csv": data("Change tabs to commas.", { accepts: ["csv"], outputs: ["csv"] }),
  "csv-delimiter-converter": data("Switch between comma, tab, semicolon and pipe separators."),
  "csv-formatter": data("Clean up quoting and spacing while keeping your data intact.", { keywords: ["prettify"] }),
  "csv-validator": data("Check that a file parses as CSV and see column and row counts.", { download: false }),
  "csv-cleaner": data("Trim cells and drop empty rows."),
  "csv-duplicates": data("Keep the first row for each duplicate key.", { keywords: ["dedupe"] }),
  "csv-missing": data("List every empty cell by column and row.", { download: false }),
  "csv-sort-filter": data("Sort by a column or keep rows that match a filter."),
  "csv-merge-columns": data("Combine two columns into one with a separator you choose."),
  "csv-split-column": data("Split one column into several using a delimiter."),
  "csv-analyzer": data("Column and row counts plus a preview table.", { download: false }),
  "json-diff": data("Compare two JSON documents and see added and removed lines.", { accepts: ["json"], download: false }),
  "json-viewer": data("Pretty-print JSON and see depth, keys and value counts.", { accepts: ["json"], download: false }),
  "statistics-calculator": data("Mean, median, min, max, range, variance and standard deviation from a list of numbers.", {
    accepts: ["text"],
    download: false,
  }),
  "standard-deviation": data("Population and sample standard deviation for a list of numbers.", { accepts: ["text"], download: false }),
  "percentile-calculator": data("Find a percentile (P0–P100) for a list of numbers.", { accepts: ["text"], download: false }),
  "csv-chart": data("Chart CSV numeric columns in an inline SVG bar chart.", { download: false, outputs: ["text"] }),
  "csv-studio": data("Spreadsheet-style CSV editor preview with column stats.", { download: true }),
  "json-schema": data("Generate JSON Schema from a JSON sample.", { accepts: ["json"], outputs: ["json"] }),
  "json-studio": data("Tree view stats and quick fixes for JSON.", { accepts: ["json"], download: false }),
};