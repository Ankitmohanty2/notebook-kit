import { ToolError } from "../types";

export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export function lineColumn(text: string, index: number): { line: number; column: number } {
  const before = text.slice(0, index);
  const line = before.split("\n").length;
  return { line, column: index - before.lastIndexOf("\n") };
}

/**
 * Finds where JSON first goes wrong. Only used after JSON.parse fails, because engine messages
 * don't consistently include a position.
 */
export function locateJsonError(text: string): { index: number; message: string } {
  let i = 0;
  const fail = (message: string): never => {
    throw { index: i, message };
  };
  const ws = () => {
    while (i < text.length && " \t\n\r".includes(text[i])) i++;
  };
  const describe = () => (i >= text.length ? "Unexpected end of input" : `Unexpected “${text[i]}”`);
  const literal = (word: string) => {
    if (text.startsWith(word, i)) i += word.length;
    else fail(describe());
  };
  const string = () => {
    i++;
    while (i < text.length) {
      const c = text[i];
      if (c === '"') return void i++;
      if (c === "\\") {
        const n = text[i + 1];
        if (n === "u") {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) fail("Invalid \\u escape");
          i += 6;
        } else if (n !== undefined && '"\\/bfnrt'.includes(n)) i += 2;
        else fail("Invalid escape sequence");
      } else if (c < " ") fail("Control character in string (use \\n or \\t)");
      else i++;
    }
    fail("Unterminated string");
  };
  const number = () => {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i));
    if (!m) fail("Invalid number");
    i += m![0].length;
  };
  const value = (): void => {
    ws();
    const c = text[i];
    if (c === "{") {
      i++;
      ws();
      if (text[i] === "}") return void i++;
      for (;;) {
        ws();
        if (text[i] !== '"') fail(text[i] === "}" ? "Trailing comma before “}”" : `Expected a "quoted" property name; ${describe().toLowerCase()}`);
        string();
        ws();
        if (text[i] !== ":") fail(`Expected “:” after property name; ${describe().toLowerCase()}`);
        i++;
        value();
        ws();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "}") return void i++;
        fail(`Expected “,” or “}”; ${describe().toLowerCase()}`);
      }
    }
    if (c === "[") {
      i++;
      ws();
      if (text[i] === "]") return void i++;
      for (;;) {
        ws();
        if (text[i] === "]") fail("Trailing comma before “]”");
        value();
        ws();
        if (text[i] === ",") {
          i++;
          continue;
        }
        if (text[i] === "]") return void i++;
        fail(`Expected “,” or “]”; ${describe().toLowerCase()}`);
      }
    }
    if (c === '"') return string();
    if (c === "-" || (c >= "0" && c <= "9")) return number();
    if (c === "t") return literal("true");
    if (c === "f") return literal("false");
    if (c === "n") return literal("null");
    if (c === "'") fail("Strings must use double quotes");
    fail(describe());
  };
  try {
    value();
    ws();
    if (i < text.length) fail(`Unexpected “${text[i]}” after the end of the JSON value`);
  } catch (e) {
    if (e && typeof e === "object" && "index" in e) return e as { index: number; message: string };
    throw e;
  }
  return { index: 0, message: "Invalid JSON" };
}

/** Parses JSON, turning failures into "Line X, column Y: reason" messages. */
export function parseJson(text: string): Json {
  try {
    return JSON.parse(text) as Json;
  } catch {
    if (!text.trim()) throw new ToolError("The input is empty.");
    const { index, message } = locateJsonError(text);
    const where = lineColumn(text, index);
    throw new ToolError(`Line ${where.line}, column ${where.column}: ${message}`, where);
  }
}

/** Parses JSON or JSON Lines (one value per non-empty line). */
export function parseJsonOrLines(text: string, jsonLines: boolean): Json[] {
  if (!jsonLines) return [parseJson(text)];
  return text
    .split(/\r?\n/)
    .map((line, i) => ({ line: line.trim(), n: i + 1 }))
    .filter((l) => l.line)
    .map(({ line, n }) => {
      try {
        return JSON.parse(line) as Json;
      } catch {
        const { index, message } = locateJsonError(line);
        throw new ToolError(`Line ${n}, column ${index + 1}: ${message}`, { line: n, column: index + 1 });
      }
    });
}

export function sortKeysDeep(value: Json): Json {
  if (Array.isArray(value)) return value.map(sortKeysDeep);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value)
        .sort((a, b) => a.localeCompare(b))
        .map((k) => [k, sortKeysDeep(value[k])]),
    );
  }
  return value;
}

export type Indent = "2" | "4" | "tab";
const indentOf = (i: Indent) => (i === "tab" ? "\t" : Number(i));

export function formatJson(text: string, opts: { indent: Indent; sortKeys: boolean; jsonLines: boolean }): string {
  const values = parseJsonOrLines(text, opts.jsonLines).map((v) => (opts.sortKeys ? sortKeysDeep(v) : v));
  if (opts.jsonLines) return values.map((v) => JSON.stringify(v)).join("\n");
  return JSON.stringify(values[0], null, indentOf(opts.indent));
}

export function minifyJson(text: string, opts: { jsonLines: boolean } = { jsonLines: false }): string {
  return parseJsonOrLines(text, opts.jsonLines)
    .map((v) => JSON.stringify(v))
    .join("\n");
}

export function sortJsonKeys(text: string, opts: { indent: Indent }): string {
  return JSON.stringify(sortKeysDeep(parseJson(text)), null, indentOf(opts.indent));
}

export interface JsonStats {
  type: string;
  keys: number;
  depth: number;
  values: number;
}

export function jsonStats(value: Json): JsonStats {
  let keys = 0;
  let values = 0;
  const walk = (v: Json, d: number): number => {
    values++;
    if (Array.isArray(v)) return v.reduce<number>((m, x) => Math.max(m, walk(x, d + 1)), d);
    if (v && typeof v === "object") {
      const entries = Object.values(v);
      keys += entries.length;
      return entries.reduce<number>((m, x) => Math.max(m, walk(x, d + 1)), d);
    }
    return d;
  };
  const depth = walk(value, 0);
  return { type: Array.isArray(value) ? "array" : value === null ? "null" : typeof value, keys, depth, values };
}

/* ---------- flatten / unflatten ---------- */

export function flatten(value: Json, opts: { separator: string; arrayStyle: "dot" | "bracket" }): Record<string, Json> {
  const out: Record<string, Json> = {};
  const walk = (v: Json, path: string) => {
    if (Array.isArray(v) && v.length) {
      v.forEach((x, i) => walk(x, opts.arrayStyle === "bracket" ? `${path}[${i}]` : path ? `${path}${opts.separator}${i}` : String(i)));
    } else if (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length) {
      for (const [k, x] of Object.entries(v)) walk(x, path ? `${path}${opts.separator}${k}` : k);
    } else {
      out[path] = v;
    }
  };
  walk(value, "");
  return out;
}

export function unflatten(flat: Json, opts: { separator: string }): Json {
  if (!flat || typeof flat !== "object" || Array.isArray(flat)) throw new ToolError("Unflatten needs a JSON object of path → value pairs.");
  const root: { [k: string]: Json } = {};
  const esc = opts.separator.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const splitter = new RegExp(`${esc}|\\[(\\d+)\\]`, "g");
  for (const [path, value] of Object.entries(flat)) {
    const parts = path
      .replace(splitter, (_, idx: string | undefined) => (idx !== undefined ? `\u0000${idx}` : "\u0000"))
      .split("\u0000")
      .filter((p, i) => p !== "" || i === 0);
    let node: Json = root;
    parts.forEach((part, i) => {
      const last = i === parts.length - 1;
      const nextIsIndex = !last && /^\d+$/.test(parts[i + 1]);
      const container = node as { [k: string]: Json } & Json[];
      const key = Array.isArray(node) ? Number(part) : part;
      if (last) {
        (container as Record<string | number, Json>)[key] = value;
      } else {
        const existing = (container as Record<string | number, Json>)[key];
        if (existing === undefined || existing === null || typeof existing !== "object") {
          (container as Record<string | number, Json>)[key] = nextIsIndex ? [] : {};
        }
        node = (container as Record<string | number, Json>)[key];
      }
    });
  }
  return root;
}

/* ---------- JSON → TypeScript ---------- */

const IDENT = /^[A-Za-z_$][A-Za-z0-9_$]*$/;

function pascal(s: string): string {
  const p = s
    .replace(/[^A-Za-z0-9]+(.)?/g, (_, c: string | undefined) => (c ? c.toUpperCase() : ""))
    .replace(/^./, (c) => c.toUpperCase());
  return /^[A-Za-z_]/.test(p) ? p : `T${p}`;
}

function singular(s: string): string {
  if (/ies$/i.test(s)) return s.replace(/ies$/i, "y");
  if (/(ss|us)$/i.test(s)) return s;
  return s.replace(/s$/i, "");
}

/** Generates TypeScript interfaces describing a JSON sample. */
export function jsonToTypescript(text: string, opts: { rootName: string; useType: boolean; readonly: boolean }): string {
  const value = parseJson(text);
  const decls: string[] = [];
  const used = new Set<string>();
  const unique = (name: string) => {
    let n = name;
    for (let i = 2; used.has(n); i++) n = `${name}${i}`;
    used.add(n);
    return n;
  };

  const typeOf = (samples: Json[], name: string): string => {
    const kinds = new Set<string>();
    const objects: { [k: string]: Json }[] = [];
    const arrays: Json[][] = [];
    for (const s of samples) {
      if (s === null) kinds.add("null");
      else if (Array.isArray(s)) arrays.push(s);
      else if (typeof s === "object") objects.push(s);
      else kinds.add(typeof s);
    }
    if (objects.length) kinds.add(objectType(objects, name));
    if (arrays.length) {
      const inner = typeOf(arrays.flat(), singular(name));
      kinds.add(arrays.flat().length === 0 ? "unknown[]" : /[|]/.test(inner) ? `(${inner})[]` : `${inner}[]`);
    }
    return kinds.size ? [...kinds].join(" | ") : "unknown";
  };

  const objectType = (objects: { [k: string]: Json }[], name: string): string => {
    const typeName = unique(pascal(name) || "Item");
    const keys = [...new Set(objects.flatMap((o) => Object.keys(o)))];
    const ro = opts.readonly ? "readonly " : "";
    const lines = keys.map((k) => {
      const present = objects.filter((o) => k in o);
      const optional = present.length < objects.length ? "?" : "";
      const prop = IDENT.test(k) ? k : JSON.stringify(k);
      return `  ${ro}${prop}${optional}: ${typeOf(present.map((o) => o[k]), k)};`;
    });
    const body = lines.length ? `{\n${lines.join("\n")}\n}` : "Record<string, never>";
    decls.push(opts.useType ? `export type ${typeName} = ${body};` : lines.length ? `export interface ${typeName} ${body}` : `export type ${typeName} = ${body};`);
    return typeName;
  };

  const rootName = pascal(opts.rootName || "Root");
  const rootType = typeOf([value], rootName);
  if (rootType !== rootName) {
    used.add(rootName);
    decls.push(`export type ${rootName} = ${rootType};`);
  }
  return decls.join("\n\n");
}
