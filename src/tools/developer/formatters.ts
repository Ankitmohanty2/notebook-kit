import { dump, load } from "js-yaml";
import { ToolError } from "../types";
import { lineColumn, type Json } from "./json";

/* ---------- SQL ---------- */

export type SqlDialect = "sql" | "postgresql" | "mysql" | "sqlite" | "transactsql" | "bigquery" | "snowflake";

export async function formatSql(sql: string, opts: { dialect: SqlDialect; indent: number; keywordCase: "upper" | "lower" | "preserve" }) {
  const { format } = await import("sql-formatter");
  try {
    return format(sql, { language: opts.dialect, tabWidth: opts.indent, keywordCase: opts.keywordCase });
  } catch (e) {
    throw new ToolError(`Couldn’t parse this SQL: ${(e as Error).message.split("\n")[0]}`);
  }
}

/**
 * Removes comments and collapses whitespace outside string literals and quoted identifiers.
 */
export function minifySql(sql: string): string {
  let out = "";
  let i = 0;
  const pushSpace = () => {
    if (out && !out.endsWith(" ")) out += " ";
  };
  while (i < sql.length) {
    const c = sql[i];
    const two = sql.slice(i, i + 2);
    if (two === "--" || c === "#") {
      while (i < sql.length && sql[i] !== "\n") i++;
      pushSpace();
    } else if (two === "/*") {
      const end = sql.indexOf("*/", i + 2);
      i = end === -1 ? sql.length : end + 2;
      pushSpace();
    } else if (c === "'" || c === '"' || c === "`" || c === "[") {
      const close = c === "[" ? "]" : c;
      let j = i + 1;
      while (j < sql.length) {
        if (sql[j] === close) {
          if (sql[j + 1] === close && c !== "[") j += 2;
          else break;
        } else j++;
      }
      out += sql.slice(i, j + 1);
      i = j + 1;
    } else if (/\s/.test(c)) {
      pushSpace();
      i++;
    } else {
      out += c;
      i++;
    }
  }
  return out
    .replace(/ ?([(),;=<>+*/]) ?/g, "$1")
    .replace(/([<>!])=/g, "$1=")
    .trim();
}

/* ---------- YAML ---------- */

function yamlError(e: unknown): never {
  const err = e as { mark?: { line: number; column: number }; reason?: string; message: string };
  if (err.mark) {
    throw new ToolError(`Line ${err.mark.line + 1}, column ${err.mark.column + 1}: ${err.reason ?? err.message}`, {
      line: err.mark.line + 1,
      column: err.mark.column + 1,
    });
  }
  throw new ToolError(err.message);
}

export function parseYaml(text: string): unknown {
  try {
    return load(text);
  } catch (e) {
    yamlError(e);
  }
}

export function formatYaml(text: string, opts: { indent: number; sortKeys: boolean }): string {
  return dump(parseYaml(text), { indent: opts.indent, sortKeys: opts.sortKeys, lineWidth: 120, noRefs: true });
}

export function yamlToJson(text: string, opts: { indent: number }): string {
  const value = parseYaml(text);
  return JSON.stringify(value, (_k, v: unknown) => (v instanceof Date ? v.toISOString() : v), opts.indent) ?? "null";
}

export function jsonToYaml(text: string, opts: { indent: number }): string {
  let value: Json;
  try {
    value = JSON.parse(text) as Json;
  } catch {
    throw new ToolError("This isn’t valid JSON. Switch the direction to convert YAML to JSON.");
  }
  return dump(value, { indent: opts.indent, lineWidth: 120, noRefs: true });
}

/** Detects JSON input by its first character. */
export function convertYamlJson(text: string, opts: { direction: "auto" | "yaml-to-json" | "json-to-yaml"; indent: number }): string {
  const t = text.trimStart();
  const isJson = opts.direction === "json-to-yaml" || (opts.direction === "auto" && (t.startsWith("{") || t.startsWith("[")));
  return isJson ? jsonToYaml(text, opts) : yamlToJson(text, opts);
}

/* ---------- XML ---------- */

type XmlToken = { kind: "open" | "close" | "self" | "text" | "comment" | "cdata" | "decl" | "doctype"; raw: string; name?: string; index: number };

export function tokenizeXml(xml: string): XmlToken[] {
  const tokens: XmlToken[] = [];
  let i = 0;
  while (i < xml.length) {
    if (xml.startsWith("<!--", i)) {
      const end = xml.indexOf("-->", i);
      if (end < 0) throw xmlError(xml, i, "Unclosed comment");
      tokens.push({ kind: "comment", raw: xml.slice(i, end + 3), index: i });
      i = end + 3;
    } else if (xml.startsWith("<![CDATA[", i)) {
      const end = xml.indexOf("]]>", i);
      if (end < 0) throw xmlError(xml, i, "Unclosed CDATA section");
      tokens.push({ kind: "cdata", raw: xml.slice(i, end + 3), index: i });
      i = end + 3;
    } else if (xml.startsWith("<?", i)) {
      const end = xml.indexOf("?>", i);
      if (end < 0) throw xmlError(xml, i, "Unclosed processing instruction");
      tokens.push({ kind: "decl", raw: xml.slice(i, end + 2), index: i });
      i = end + 2;
    } else if (xml.startsWith("<!", i)) {
      let depth = 0;
      let j = i;
      for (; j < xml.length; j++) {
        if (xml[j] === "[") depth++;
        else if (xml[j] === "]") depth--;
        else if (xml[j] === ">" && depth === 0) break;
      }
      tokens.push({ kind: "doctype", raw: xml.slice(i, j + 1), index: i });
      i = j + 1;
    } else if (xml[i] === "<") {
      let j = i + 1;
      let quote: string | null = null;
      for (; j < xml.length; j++) {
        const c = xml[j];
        if (quote) {
          if (c === quote) quote = null;
        } else if (c === '"' || c === "'") quote = c;
        else if (c === ">") break;
        else if (c === "<") throw xmlError(xml, j, "Unexpected “<” inside a tag");
      }
      if (j >= xml.length) throw xmlError(xml, i, "Unclosed tag");
      const raw = xml.slice(i, j + 1);
      const name = raw.match(/^<\/?\s*([^\s/>]+)/)?.[1];
      if (!name) throw xmlError(xml, i, "Tag without a name");
      const kind = raw.startsWith("</") ? "close" : raw.endsWith("/>") ? "self" : "open";
      tokens.push({ kind, raw, name, index: i });
      i = j + 1;
    } else {
      const next = xml.indexOf("<", i);
      const end = next < 0 ? xml.length : next;
      tokens.push({ kind: "text", raw: xml.slice(i, end), index: i });
      i = end;
    }
  }
  return tokens;
}

function xmlError(xml: string, index: number, message: string): ToolError {
  const where = lineColumn(xml, index);
  return new ToolError(`Line ${where.line}, column ${where.column}: ${message}`, where);
}

/** Checks well-formedness: tag nesting, a single root, and attribute syntax. */
export function validateXml(xml: string): { elements: number; depth: number; root: string } {
  if (!xml.trim()) throw new ToolError("The input is empty.");
  const stack: XmlToken[] = [];
  let elements = 0;
  let depth = 0;
  let roots = 0;
  let root = "";
  for (const t of tokenizeXml(xml)) {
    if (t.kind === "open" || t.kind === "self") {
      const attrs = t.raw.replace(/^<\s*[^\s/>]+/, "").replace(/\/?>$/, "");
      const bad = attrs.replace(/\s+[^\s=]+\s*=\s*("[^"]*"|'[^']*')/g, "").trim();
      if (bad) throw xmlError(xml, t.index, `Malformed attribute near “${bad.slice(0, 20)}” in <${t.name}>`);
      const names = [...attrs.matchAll(/([^\s=]+)\s*=/g)].map((m) => m[1]);
      const dup = names.find((n, k) => names.indexOf(n) !== k);
      if (dup) throw xmlError(xml, t.index, `Duplicate attribute “${dup}” in <${t.name}>`);
      if (stack.length === 0) {
        roots++;
        root ||= t.name!;
        if (roots > 1) throw xmlError(xml, t.index, "Only one root element is allowed");
      }
      elements++;
      if (t.kind === "open") {
        stack.push(t);
        depth = Math.max(depth, stack.length);
      } else depth = Math.max(depth, stack.length + 1);
    } else if (t.kind === "close") {
      const open = stack.pop();
      if (!open) throw xmlError(xml, t.index, `Closing tag </${t.name}> has no matching opening tag`);
      if (open.name !== t.name) throw xmlError(xml, t.index, `Expected </${open.name}> but found </${t.name}>`);
    } else if (t.kind === "text" && stack.length === 0 && t.raw.trim()) {
      throw xmlError(xml, t.index, "Text outside the root element");
    } else if (t.kind === "text" && /&(?!(?:[a-zA-Z][\w.-]*|#\d+|#x[0-9a-fA-F]+);)/.test(t.raw)) {
      const at = t.index + t.raw.search(/&(?!(?:[a-zA-Z][\w.-]*|#\d+|#x[0-9a-fA-F]+);)/);
      throw xmlError(xml, at, "Unescaped “&” (use &amp;)");
    }
  }
  if (stack.length) throw xmlError(xml, stack.at(-1)!.index, `<${stack.at(-1)!.name}> is never closed`);
  if (!roots) throw new ToolError("No root element found.");
  return { elements, depth, root };
}

export function formatXml(xml: string, opts: { indent: string; collapseEmpty: boolean }): string {
  validateXml(xml);
  const tokens = tokenizeXml(xml);
  const lines: string[] = [];
  let level = 0;
  const pad = () => opts.indent.repeat(level);
  for (let k = 0; k < tokens.length; k++) {
    const t = tokens[k];
    if (t.kind === "text") {
      const text = t.raw.trim();
      if (text) lines.push(pad() + text.replace(/\s+/g, " "));
      continue;
    }
    if (t.kind === "open") {
      const next = tokens[k + 1];
      const after = tokens[k + 2];
      // Keep <a>short text</a> and <a></a> on one line.
      if (next?.kind === "text" && after?.kind === "close" && after.name === t.name && !next.raw.includes("\n")) {
        lines.push(pad() + t.raw + next.raw.trim() + after.raw);
        k += 2;
        continue;
      }
      if (next?.kind === "close" && next.name === t.name) {
        lines.push(pad() + (opts.collapseEmpty ? t.raw.replace(/\s*>$/, "/>") : t.raw + next.raw));
        k += 1;
        continue;
      }
      lines.push(pad() + t.raw);
      level++;
      continue;
    }
    if (t.kind === "close") {
      level = Math.max(0, level - 1);
      lines.push(pad() + t.raw);
      continue;
    }
    lines.push(pad() + t.raw.trim());
  }
  return lines.join("\n");
}

export function minifyXml(xml: string): string {
  validateXml(xml);
  return tokenizeXml(xml)
    .filter((t) => t.kind !== "comment")
    .map((t) => (t.kind === "text" ? t.raw.replace(/\s+/g, " ").trim() : t.raw))
    .join("");
}

/* ---------- CSS ---------- */

/** Splits CSS into strings, comments and everything else so edits never touch string contents. */
function cssChunks(css: string): { kind: "code" | "string" | "comment"; text: string }[] {
  const out: { kind: "code" | "string" | "comment"; text: string }[] = [];
  let i = 0;
  let code = "";
  const flush = () => {
    if (code) out.push({ kind: "code", text: code });
    code = "";
  };
  while (i < css.length) {
    if (css.startsWith("/*", i)) {
      flush();
      const end = css.indexOf("*/", i + 2);
      const stop = end < 0 ? css.length : end + 2;
      out.push({ kind: "comment", text: css.slice(i, stop) });
      i = stop;
    } else if (css[i] === '"' || css[i] === "'") {
      flush();
      const q = css[i];
      let j = i + 1;
      while (j < css.length && css[j] !== q && css[j] !== "\n") j += css[j] === "\\" ? 2 : 1;
      out.push({ kind: "string", text: css.slice(i, j + 1) });
      i = j + 1;
    } else {
      code += css[i++];
    }
  }
  flush();
  return out;
}

export function minifyCss(css: string, opts: { keepLicense: boolean } = { keepLicense: true }): string {
  return cssChunks(css)
    .map((c) => {
      if (c.kind === "string") return c.text;
      if (c.kind === "comment") return opts.keepLicense && c.text.startsWith("/*!") ? c.text : "";
      return c.text
        .replace(/\s+/g, " ")
        .replace(/\s*([{};,>~+])\s*/g, "$1")
        .replace(/\s*:\s*/g, ":")
        .replace(/;}/g, "}")
        .replace(/(^|[^\w.-])0(?:px|em|rem|%|pt|vh|vw)(?=[\s;}),])/g, "$10")
        .replace(/(^|[\s:(,])0+\.(\d)/g, "$1.$2");
    })
    .join("")
    .replace(/(\S):(\w+)\s+\{/g, "$1:$2{")
    .trim();
}

/* ---------- HTML ---------- */

const PRESERVE = /<(pre|textarea|script|style)\b[\s\S]*?<\/\1\s*>/gi;

/** Removes comments and collapsible whitespace; leaves pre/textarea/script/style untouched. */
export function minifyHtml(html: string, opts: { removeComments: boolean }): string {
  const kept: string[] = [];
  // Tag-shaped placeholders so whitespace around them collapses like around real tags.
  let s = html.replace(PRESERVE, (m) => {
    kept.push(m);
    return `<\u0000${kept.length - 1}\u0000>`;
  });
  if (opts.removeComments) s = s.replace(/<!--(?!\[if)[\s\S]*?-->/g, "");
  s = s
    .replace(/\s+/g, " ")
    .replace(/>\s+</g, "><")
    .replace(/\s+(\/?>)/g, "$1")
    .trim();
  return s.replace(/<\u0000(\d+)\u0000>/g, (_, n: string) => kept[Number(n)]);
}
