"use client";

import { insightTool } from "../shared/insight-tool";
import { textTool } from "../shared/text-tool";
import type { ToolComponent } from "../types";
import {
  analyzeCsv,
  cleanCsv,
  convertDelimiter,
  csvToJson,
  detectDelimiter,
  filterCsv,
  findMissing,
  formatCsv,
  jsonToCsv,
  mergeColumns,
  parseCsv,
  removeDuplicateRows,
  sortCsv,
  splitColumn,
  validateCsv,
  type Delimiter,
} from "./csv";
import { jsonDiff } from "./json-diff";
import { formatJson, jsonStats, parseJson } from "../developer/json";
import { percentile, standardDeviation, statistics } from "./stats";

const delim = (v: string): Delimiter => (v === "\t" || v === "tab" ? "\t" : (v as Delimiter));

export const DATA_TOOLS: Record<string, ToolComponent> = {
  "csv-to-json": textTool<{ delimiter: string }>({
    run: (input, o) => csvToJson(input, o.delimiter === "auto" ? undefined : delim(o.delimiter)),
    accept: ".csv,.tsv,.txt,text/csv",
    sample: "name,score\nAda,98\nBob,87",
    options: [
      {
        type: "select",
        key: "delimiter",
        label: "Delimiter",
        default: "auto",
        choices: [
          { value: "auto", label: "Auto-detect" },
          { value: ",", label: "Comma" },
          { value: "\t", label: "Tab" },
          { value: ";", label: "Semicolon" },
          { value: "|", label: "Pipe" },
        ],
      },
    ],
    output: { extension: "json", mime: "application/json" },
  }),
  "json-to-csv": textTool<{ delimiter: string }>({
    run: (input, o) => jsonToCsv(input, delim(o.delimiter)),
    accept: ".json,application/json",
    sample: '[{"name":"Ada","role":"dev"},{"name":"Bob","role":"ops"}]',
    options: [
      {
        type: "select",
        key: "delimiter",
        label: "Delimiter",
        default: ",",
        choices: [
          { value: ",", label: "Comma (CSV)" },
          { value: "\t", label: "Tab (TSV)" },
          { value: ";", label: "Semicolon" },
        ],
      },
    ],
    output: { extension: "csv", mime: "text/csv" },
  }),
  "csv-to-tsv": textTool({
    run: (input) => {
      const { headers, rows } = parseCsv(input);
      return formatCsv({ headers, rows }, "\t");
    },
    accept: ".csv,text/csv",
    output: { extension: "tsv", mime: "text/tab-separated-values" },
  }),
  "tsv-to-csv": textTool({
    run: (input) => {
      const { headers, rows } = parseCsv(input, "\t");
      return formatCsv({ headers, rows }, ",");
    },
    accept: ".tsv,.txt",
    output: { extension: "csv", mime: "text/csv" },
  }),
  "csv-delimiter-converter": textTool<{ from: string; to: string }>({
    run: (input, o) => convertDelimiter(input, o.from === "auto" ? detectDelimiter(input) : o.from, delim(o.to)),
    options: [
      {
        type: "select",
        key: "from",
        label: "From",
        default: "auto",
        choices: [
          { value: "auto", label: "Auto" },
          { value: ",", label: "Comma" },
          { value: "\t", label: "Tab" },
          { value: ";", label: ";" },
          { value: "|", label: "|" },
        ],
      },
      {
        type: "select",
        key: "to",
        label: "To",
        default: ";",
        choices: [
          { value: ",", label: "Comma" },
          { value: "\t", label: "Tab" },
          { value: ";", label: ";" },
          { value: "|", label: "|" },
        ],
      },
    ],
  }),
  "csv-formatter": textTool<{ delimiter: string }>({
    run: (input, o) => {
      const d = o.delimiter === "auto" ? detectDelimiter(input) : delim(o.delimiter);
      return formatCsv(parseCsv(input, d), d);
    },
    options: [
      {
        type: "select",
        key: "delimiter",
        label: "Delimiter",
        default: "auto",
        choices: [
          { value: "auto", label: "Auto-detect" },
          { value: ",", label: "Comma" },
          { value: "\t", label: "Tab" },
        ],
      },
    ],
    accept: ".csv,.tsv",
  }),
  "csv-validator": textTool({
    run: (input) => validateCsv(input),
    accept: ".csv,.tsv",
  }),
  "csv-cleaner": textTool<{ trimCells: boolean; dropEmptyRows: boolean }>({
    run: (input, o) => cleanCsv(input, o.trimCells, o.dropEmptyRows),
    options: [
      { type: "toggle", key: "trimCells", label: "Trim cells", default: true },
      { type: "toggle", key: "dropEmptyRows", label: "Drop empty rows", default: true },
    ],
  }),
  "csv-duplicates": textTool<{ byColumn: number }>({
    run: (input, o) => removeDuplicateRows(input, o.byColumn),
    options: [{ type: "number", key: "byColumn", label: "Key column (0 = whole row)", default: 0, min: 0, step: 1 }],
  }),
  "csv-missing": textTool({ run: findMissing }),
  "csv-merge-columns": textTool<{ colA: number; colB: number; sep: string }>({
    run: (input, o) => mergeColumns(input, o.colA, o.colB, o.sep),
    options: [
      { type: "number", key: "colA", label: "Column A", default: 1, min: 1, step: 1 },
      { type: "number", key: "colB", label: "Column B", default: 2, min: 1, step: 1 },
      { type: "text", key: "sep", label: "Separator", default: " ", maxLength: 20 },
    ],
  }),
  "csv-split-column": textTool<{ col: number; sep: string; parts: number }>({
    run: (input, o) => splitColumn(input, o.col, o.sep, o.parts),
    options: [
      { type: "number", key: "col", label: "Column", default: 1, min: 1, step: 1 },
      { type: "text", key: "sep", label: "Split on", default: ",", maxLength: 10 },
      { type: "number", key: "parts", label: "Max parts", default: 2, min: 2, max: 10, step: 1 },
    ],
  }),
  "csv-sort-filter": textTool<{ mode: string; col: number; numeric: boolean; descending: boolean; op: string; value: string }>({
    run: (input, o) =>
      o.mode === "filter"
        ? filterCsv(input, o.col, o.op, o.value)
        : sortCsv(input, o.col, o.numeric, o.descending),
    options: [
      {
        type: "select",
        key: "mode",
        label: "Mode",
        default: "sort",
        segmented: true,
        choices: [
          { value: "sort", label: "Sort" },
          { value: "filter", label: "Filter" },
        ],
      },
      { type: "number", key: "col", label: "Column", default: 1, min: 1, step: 1 },
      { type: "toggle", key: "numeric", label: "Numeric sort", default: false },
      { type: "toggle", key: "descending", label: "Descending", default: false },
      {
        type: "select",
        key: "op",
        label: "Filter",
        default: "contains",
        choices: [
          { value: "contains", label: "Contains" },
          { value: "equals", label: "Equals" },
          { value: "starts", label: "Starts with" },
          { value: "not-empty", label: "Not empty" },
        ],
      },
      { type: "text", key: "value", label: "Filter value", default: "", maxLength: 200 },
    ],
  }),
  "csv-analyzer": insightTool({
    run: analyzeCsv,
    inputLabel: "CSV data",
  }),
  "json-diff": textTool<{ right: string }>({
    run: (input, o) => jsonDiff(input, o.right),
    inputLabel: "Left JSON",
    outputLabel: "Diff",
    placeholder: '{"a": 1}',
    options: [{ type: "text", key: "right", label: "Right JSON", default: '{"a": 2}', placeholder: '{"a": 2}', maxLength: 500_000 }],
  }),
  "json-viewer": insightTool({
    run: (input) => {
      parseJson(input);
      const pretty = formatJson(input, { indent: "2", sortKeys: false, jsonLines: false });
      const v = parseJson(input);
      const s = jsonStats(v);
      return {
        summary: `Depth ${s.depth} · ${s.values} values · ${s.keys} object keys`,
        rows: [{ label: "Pretty JSON", value: pretty, mono: true }],
        metrics: [
          { label: "Type", value: s.type },
          { label: "Keys", value: s.keys },
          { label: "Depth", value: s.depth },
        ],
      };
    },
  }),
  "statistics-calculator": textTool({ run: statistics, placeholder: "1 2 3 4 5" }),
  "standard-deviation": textTool({ run: standardDeviation, placeholder: "2 4 4 4 5 5 7 9" }),
  "percentile-calculator": textTool<{ p: number }>({
    run: (input, o) => percentile(input, o.p),
    options: [{ type: "slider", key: "p", label: "Percentile", default: 50, min: 0, max: 100, step: 1 }],
  }),
  "csv-chart": textTool({
    run: (input) => {
      const { headers, rows } = parseCsv(input);
      const col = 1;
      const vals = rows.map((r) => Number(r[col])).filter((n) => !Number.isNaN(n));
      const max = Math.max(...vals, 1);
      const bars = vals.map((v, i) => `<rect x="${i * 24}" y="${120 - (v / max) * 100}" width="20" height="${(v / max) * 100}" fill="#6366f1"/>`).join("");
      return `<svg xmlns="http://www.w3.org/2000/svg" width="${vals.length * 24}" height="120"><text x="0" y="12" font-size="10">${headers[col] ?? "col"}</text>${bars}</svg>`;
    },
    sample: "month,sales\nJan,10\nFeb,25\nMar,15",
    output: { extension: "svg", mime: "image/svg+xml" },
  }),
  "csv-studio": textTool({
    run: (input) => formatCsv(parseCsv(input), detectDelimiter(input) ?? ","),
    sample: "a,b\n1,2",
    note: "Edits are plain-text CSV; formatting normalises quoting.",
  }),
  "json-schema": textTool({
    run: (input) => {
      const v = parseJson(input);
      const schema = (val: unknown): unknown => {
        if (val === null) return { type: "null" };
        if (Array.isArray(val)) return { type: "array", items: val.length ? schema(val[0]) : {} };
        if (typeof val === "object") {
          const props: Record<string, unknown> = {};
          for (const [k, x] of Object.entries(val as Record<string, unknown>)) props[k] = schema(x);
          return { type: "object", properties: props };
        }
        return { type: typeof val };
      };
      const body = schema(v) as Record<string, unknown>;
      return JSON.stringify({ $schema: "https://json-schema.org/draft/2020-12/schema", ...body }, null, 2);
    },
    accept: ".json,application/json",
    sample: '{"id":1,"name":"Ada","tags":["a"]}',
    output: { extension: "json", mime: "application/json" },
  }),
  "json-studio": textTool({
    run: (input) => {
      const v = parseJson(input);
      const s = jsonStats(v);
      return `${formatJson(input, { indent: "2", sortKeys: false, jsonLines: false })}\n\n/* depth ${s.depth} · keys ${s.keys} */`;
    },
    accept: ".json,application/json",
  }),
};