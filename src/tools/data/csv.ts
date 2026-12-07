import { ToolError } from "../types";

export type Delimiter = "," | "\t" | ";" | "|";

export interface CsvTable {
  headers: string[];
  rows: string[][];
}

/** RFC 4180-style CSV parse (quoted fields, doubled quotes). */
export function parseCsv(text: string, delimiter: string = ","): CsvTable {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  const d = delimiter.length === 1 ? delimiter : ",";
  const pushField = () => {
    row.push(field);
    field = "";
  };
  const pushRow = () => {
    if (row.length || field) pushField();
    if (row.some((c) => c !== "") || rows.length === 0) rows.push(row);
    row = [];
  };
  const t = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (inQuotes) {
      if (ch === '"') {
        if (t[i + 1] === '"') {
          field += '"';
          i++;
        } else inQuotes = false;
      } else field += ch;
      continue;
    }
    if (ch === '"') {
      inQuotes = true;
      continue;
    }
    if (ch === d) {
      pushField();
      continue;
    }
    if (ch === "\n") {
      pushRow();
      continue;
    }
    field += ch;
  }
  if (field || row.length) pushRow();
  if (!rows.length) return { headers: [], rows: [] };
  const headers = rows[0].map((h, i) => (h.trim() ? h : `column_${i + 1}`));
  const body = rows.slice(1);
  return { headers, rows: body };
}

export function formatCsv(table: CsvTable, delimiter: Delimiter = ","): string {
  const esc = (s: string) => (/[",\n\r\t]/.test(s) || s.includes(delimiter) ? `"${s.replace(/"/g, '""')}"` : s);
  const line = (cells: string[]) => cells.map(esc).join(delimiter);
  return [line(table.headers), ...table.rows.map(line)].join("\n");
}

export function detectDelimiter(sample: string): Delimiter {
  const line = sample.split(/\r?\n/).find((l) => l.trim()) ?? "";
  const counts: [Delimiter, number][] = [
    [",", (line.match(/,/g) ?? []).length],
    ["\t", (line.match(/\t/g) ?? []).length],
    [";", (line.match(/;/g) ?? []).length],
    ["|", (line.match(/\|/g) ?? []).length],
  ];
  counts.sort((a, b) => b[1] - a[1]);
  return counts[0][1] > 0 ? counts[0][0] : ",";
}

export function csvToJson(text: string, delimiter?: string): string {
  const d = delimiter?.trim() || detectDelimiter(text);
  const { headers, rows } = parseCsv(text, d);
  if (!headers.length) throw new ToolError("The file looks empty.");
  const objects = rows.map((r) => Object.fromEntries(headers.map((h, i) => [h, r[i] ?? ""])));
  return JSON.stringify(objects, null, 2);
}

export function jsonToCsv(jsonText: string, delimiter: Delimiter = ","): string {
  const data = JSON.parse(jsonText) as unknown;
  if (!Array.isArray(data) || !data.length) throw new ToolError("Paste a JSON array of objects.");
  const headers = [...new Set(data.flatMap((row) => (row && typeof row === "object" ? Object.keys(row as object) : [])))];
  if (!headers.length) throw new ToolError("The array has no object rows.");
  const rows = data.map((row) => headers.map((h) => String((row as Record<string, unknown>)[h] ?? "")));
  return formatCsv({ headers, rows }, delimiter);
}

export function convertDelimiter(text: string, from: string, to: Delimiter): string {
  const { headers, rows } = parseCsv(text, from || detectDelimiter(text));
  return formatCsv({ headers, rows }, to);
}

export function validateCsv(text: string): string {
  parseCsv(text);
  const { headers, rows } = parseCsv(text);
  return `Valid CSV: ${headers.length} column${headers.length === 1 ? "" : "s"}, ${rows.length} data row${rows.length === 1 ? "" : "s"}.`;
}

export function cleanCsv(text: string, trimCells: boolean, dropEmptyRows: boolean): string {
  let { headers, rows } = parseCsv(text);
  if (trimCells) {
    headers = headers.map((h) => h.trim());
    rows = rows.map((r) => r.map((c) => c.trim()));
  }
  if (dropEmptyRows) rows = rows.filter((r) => r.some((c) => c !== ""));
  return formatCsv({ headers, rows });
}

export function removeDuplicateRows(text: string, keyColumn: number): string {
  const { headers, rows } = parseCsv(text);
  const seen = new Set<string>();
  const out: string[][] = [];
  for (const r of rows) {
    const key = keyColumn > 0 ? (r[keyColumn - 1] ?? "") : r.join("\0");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return formatCsv({ headers, rows: out });
}

export function analyzeCsv(text: string) {
  const { headers, rows } = parseCsv(text);
  const empty = rows.reduce((n, r) => n + r.filter((c) => c === "").length, 0);
  return {
    metrics: [
      { label: "Columns", value: headers.length },
      { label: "Data rows", value: rows.length },
      { label: "Empty cells", value: empty },
    ],
    table: {
      caption: "Preview",
      columns: ["#", ...headers],
      rows: rows.slice(0, 25).map((r, i) => [i + 1, ...r]),
    },
    summary: headers.length ? `Headers: ${headers.join(", ")}` : "No headers detected.",
  };
}

export function findMissing(text: string): string {
  const { headers, rows } = parseCsv(text);
  const miss: string[] = [];
  rows.forEach((r, ri) => r.forEach((c, ci) => c === "" && miss.push(`${headers[ci] ?? ci + 1} row ${ri + 1}`)));
  return miss.length ? miss.join("\n") : "No empty cells in the data rows.";
}

export function mergeColumns(text: string, a: number, b: number, separator: string): string {
  const { headers, rows } = parseCsv(text);
  if (a < 1 || b < 1 || a > headers.length || b > headers.length) throw new ToolError("Column numbers are out of range.");
  const name = `${headers[a - 1]}${separator}${headers[b - 1]}`;
  const merged = rows.map((r) => [...r, (r[a - 1] ?? "") + separator + (r[b - 1] ?? "")]);
  return formatCsv({ headers: [...headers, name], rows: merged });
}

export function splitColumn(text: string, col: number, separator: string, limit: number): string {
  const { headers, rows } = parseCsv(text);
  if (col < 1 || col > headers.length) throw new ToolError("Column number is out of range.");
  const maxParts = Math.max(2, limit);
  const newHeaders = [...headers];
  for (let i = 1; i < maxParts; i++) newHeaders.splice(col, 0, `${headers[col - 1]}_${i + 1}`);
  const out = rows.map((r) => {
    const parts = (r[col - 1] ?? "").split(separator);
    while (parts.length < maxParts) parts.push("");
    const copy = [...r];
    copy.splice(col - 1, 1, ...parts.slice(0, maxParts));
    return copy;
  });
  return formatCsv({ headers: newHeaders, rows: out });
}

export function sortCsv(text: string, col: number, numeric: boolean, descending: boolean): string {
  const { headers, rows } = parseCsv(text);
  if (col < 1 || col > headers.length) throw new ToolError("Column number is out of range.");
  const sorted = [...rows].sort((a, b) => {
    const x = a[col - 1] ?? "";
    const y = b[col - 1] ?? "";
    const cmp = numeric ? Number(x) - Number(y) || x.localeCompare(y) : x.localeCompare(y, undefined, { numeric: true });
    return descending ? -cmp : cmp;
  });
  return formatCsv({ headers, rows: sorted });
}

export function filterCsv(text: string, col: number, op: string, value: string): string {
  const { headers, rows } = parseCsv(text);
  if (col < 1 || col > headers.length) throw new ToolError("Column number is out of range.");
  const keep = rows.filter((r) => {
    const cell = r[col - 1] ?? "";
    if (op === "contains") return cell.includes(value);
    if (op === "equals") return cell === value;
    if (op === "starts") return cell.startsWith(value);
    if (op === "not-empty") return cell !== "";
    return true;
  });
  return formatCsv({ headers, rows: keep });
}