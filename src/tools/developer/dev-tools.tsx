"use client";

import { insightTool } from "../shared/insight-tool";
import { textTool } from "../shared/text-tool";
import type { OptionSpec, ToolComponent } from "../types";
import {
  base32Decode,
  base32Encode,
  base64Decode,
  base64Encode,
  bytesToText,
  convertBytes,
  fromCodePoints,
  fromMorse,
  fromUnicodeEscapes,
  hexDecode,
  hexEncode,
  htmlDecode,
  htmlEncode,
  isMorse,
  jsonEscape,
  jsonUnescape,
  regexEscape,
  rot13,
  rot47,
  toCodePoints,
  toMorse,
  toUnicodeEscapes,
  urlDecode,
  urlEncode,
  type Radix,
} from "./encoding";
import {
  convertYamlJson,
  formatSql,
  formatXml,
  formatYaml,
  minifyCss,
  minifyHtml,
  minifySql,
  minifyXml,
  validateXml,
  type SqlDialect,
} from "./formatters";
import { flatten, formatJson, jsonStats, jsonToTypescript, minifyJson, parseJson, sortJsonKeys, unflatten, type Indent } from "./json";
import {
  buildQuery,
  extractMatches,
  hashText,
  mimeLookup,
  parseQuery,
  parseUrl,
  testRegex,
  textDiff,
  timestampConvert,
} from "./extras";
import { JwtDecoderTool } from "./jwt-decoder-tool";
import { DEV_MORE_TOOLS } from "./dev-more-tools";
import { prettierFormat } from "./prettier";

const enc = new TextEncoder();

const DIRECTION: OptionSpec = {
  type: "select",
  key: "direction",
  label: "Direction",
  segmented: true,
  default: "auto",
  choices: [
    { value: "auto", label: "Auto" },
    { value: "encode", label: "Encode" },
    { value: "decode", label: "Decode" },
  ],
};

const INDENT: OptionSpec = {
  type: "select",
  key: "indent",
  label: "Indentation",
  segmented: true,
  default: "2",
  choices: [
    { value: "2", label: "2 spaces" },
    { value: "4", label: "4 spaces" },
    { value: "tab", label: "Tab" },
  ],
};

const NUM_INDENT: OptionSpec = { type: "slider", key: "indent", label: "Indent width", default: 2, min: 1, max: 8, unit: " spaces" };

const JSON_SAMPLE = `{"name":"Notebook Kit","version":2,"tags":["local","private"],"owner":{"team":"tools","active":true},"limits":null}`;
const JSON_OUT = { extension: "json", mime: "application/json" };

const bytesTool = (radix: Radix, sample: string) =>
  textTool<{ direction: "auto" | "encode" | "decode" }>({
    run: (t, o) => convertBytes(t, radix, o.direction),
    options: [DIRECTION],
    sample,
    note: "Text is encoded as UTF-8 bytes, so accented letters and emoji use more than one byte.",
  });

export const DEV_TOOLS: Record<string, ToolComponent> = {
  base64: textTool<{ urlSafe: boolean; wrap: boolean }>({
    run: base64Encode,
    options: [
      { type: "toggle", key: "urlSafe", label: "URL-safe (- and _ , no padding)", default: false },
      { type: "toggle", key: "wrap", label: "Wrap lines at 76 characters", default: false },
    ],
    sample: "Hello, world! 👋",
    outputLabel: "Base64",
  }),
  "base64-decode": textTool({
    run: base64Decode,
    sample: "SGVsbG8sIHdvcmxkISDwn5GL",
    inputLabel: "Base64",
    note: "Accepts standard and URL-safe Base64, with or without padding, and data: URLs.",
  }),
  "base32-encoder": textTool<{ direction: "auto" | "encode" | "decode"; padding: boolean }>({
    run: (t, o) => {
      const looksB32 = /^[A-Z2-7=\s]+$/.test(t.trim()) && t.trim().length % 8 === 0;
      const decode = o.direction === "decode" || (o.direction === "auto" && looksB32);
      return decode ? bytesToText(base32Decode(t)) : base32Encode(enc.encode(t), o.padding);
    },
    options: [DIRECTION, { type: "toggle", key: "padding", label: "Pad with =", default: true }],
    sample: "Notebook Kit",
  }),
  "hex-encoder": textTool<{ separator: string; uppercase: boolean }>({
    run: hexEncode,
    options: [
      {
        type: "select",
        key: "separator",
        label: "Between bytes",
        default: " ",
        choices: [
          { value: " ", label: "Space" },
          { value: "", label: "Nothing" },
          { value: ":", label: "Colon" },
          { value: "\n", label: "New line" },
        ],
      },
      { type: "toggle", key: "uppercase", label: "Uppercase", default: false },
    ],
    sample: "Hi there",
  }),
  "hex-decoder": textTool({ run: hexDecode, sample: "48 69 20 74 68 65 72 65", note: "Spaces, colons and 0x prefixes are ignored." }),
  "binary-converter": bytesTool(2, "Hi"),
  "octal-converter": bytesTool(8, "Hi"),
  "ascii-converter": bytesTool(10, "Hello"),
  "url-encoder": textTool<{ mode: "component" | "uri"; spaceAsPlus: boolean }>({
    run: urlEncode,
    options: [
      {
        type: "select",
        key: "mode",
        label: "Encode as",
        default: "component",
        choices: [
          { value: "component", label: "Query value (encode everything)" },
          { value: "uri", label: "Whole URL (keep : / ? & =)" },
        ],
      },
      { type: "toggle", key: "spaceAsPlus", label: "Spaces as +", default: false },
    ],
    sample: "price < 10 & café = yes",
  }),
  "url-decoder": textTool<{ plusAsSpace: boolean }>({
    run: urlDecode,
    options: [{ type: "toggle", key: "plusAsSpace", label: "Treat + as space", default: true }],
    sample: "price%20%3C%2010%20%26%20caf%C3%A9%20%3D%20yes",
  }),
  "html-entities": textTool<{ nonAscii: boolean }>({
    run: htmlEncode,
    options: [{ type: "toggle", key: "nonAscii", label: "Also encode non-ASCII characters", default: false }],
    sample: `<a href="/x">Tom & Jerry’s “show”</a>`,
    output: { extension: "html", mime: "text/html" },
  }),
  "html-decode": textTool({ run: htmlDecode, sample: "&lt;p&gt;Fish &amp; chips &mdash; &pound;9 &#x1F41F;&lt;/p&gt;" }),
  rot13: textTool<{ variant: "rot13" | "rot47" }>({
    run: (t, o) => (o.variant === "rot47" ? rot47(t) : rot13(t)),
    options: [
      {
        type: "select",
        key: "variant",
        label: "Cipher",
        segmented: true,
        default: "rot13",
        choices: [
          { value: "rot13", label: "ROT13 (letters)" },
          { value: "rot47", label: "ROT47 (all ASCII)" },
        ],
      },
    ],
    sample: "Why did the chicken cross the road?",
    note: "ROT13 is for hiding spoilers, not for security. Applying it twice gives back the original.",
  }),
  "morse-code": textTool<{ direction: "auto" | "encode" | "decode" }>({
    run: (t, o) => (o.direction === "decode" || (o.direction === "auto" && isMorse(t)) ? fromMorse(t) : toMorse(t)),
    options: [DIRECTION],
    sample: "SOS need help",
    note: "Letters are separated by spaces and words by “/”.",
  }),
  "code-point-converter": textTool<{ direction: "auto" | "encode" | "decode"; format: "U+" | "decimal" | "html" }>({
    run: (t, o) => {
      const looks = /^(\s*(U\+[0-9a-f]+|0x[0-9a-f]+|&#x?[0-9a-f]+;|\d+)\s*)+$/i.test(t);
      return o.direction === "decode" || (o.direction === "auto" && looks) ? fromCodePoints(t) : toCodePoints(t, o);
    },
    options: [
      DIRECTION,
      {
        type: "select",
        key: "format",
        label: "Output format",
        default: "U+",
        choices: [
          { value: "U+", label: "U+1F600" },
          { value: "decimal", label: "128512" },
          { value: "html", label: "&#x1F600;" },
        ],
      },
    ],
    sample: "Hé 😀",
  }),
  "unicode-converter": textTool<{ direction: "auto" | "encode" | "decode"; style: "js" | "es6" | "python" | "css"; asciiToo: boolean }>({
    run: (t, o) =>
      o.direction === "decode" || (o.direction === "auto" && /\\u|\\U/.test(t)) ? fromUnicodeEscapes(t) : toUnicodeEscapes(t, o),
    options: [
      DIRECTION,
      {
        type: "select",
        key: "style",
        label: "Escape style",
        default: "js",
        choices: [
          { value: "js", label: "JavaScript \\uXXXX" },
          { value: "es6", label: "ES6 \\u{X}" },
          { value: "python", label: "Python \\U0001F600" },
          { value: "css", label: "CSS \\1F600" },
        ],
      },
      { type: "toggle", key: "asciiToo", label: "Escape plain ASCII too", default: false },
    ],
    sample: "Café ☕ 😀",
  }),
  "json-escape": textTool<{ quotes: boolean }>({
    run: jsonEscape,
    options: [{ type: "toggle", key: "quotes", label: "Wrap in quotes", default: false }],
    sample: 'He said "hi"\n\tthen left \\ fast',
  }),
  "json-unescape": textTool({ run: jsonUnescape, sample: 'He said \\"hi\\"\\n\\tthen left \\\\ fast' }),
  "regex-escape": textTool({ run: regexEscape, sample: "price: $9.99 (approx.) [USD]" }),

  "json-formatter": textTool<{ indent: Indent; sortKeys: boolean; jsonLines: boolean; minify: boolean }>({
    run: (t, o) => (o.minify ? minifyJson(t, o) : formatJson(t, o)),
    options: [
      { ...INDENT, group: "Formatting" },
      { type: "toggle", key: "sortKeys", label: "Sort keys alphabetically", default: false, group: "Formatting" },
      { type: "toggle", key: "jsonLines", label: "JSON Lines (one value per line)", default: false, group: "Formatting" },
      { type: "toggle", key: "minify", label: "Minify instead", default: false, group: "Formatting" },
    ],
    sample: JSON_SAMPLE,
    inputLabel: "JSON",
    output: JSON_OUT,
    accept: ".json,.jsonl,.ndjson,application/json,text/plain",
    wrap: false,
  }),
  "json-validator": insightTool({
    run: (t) => {
      const value = parseJson(t);
      const s = jsonStats(value);
      return {
        metrics: [
          { label: "Status", value: "Valid ✓" },
          { label: "Root type", value: s.type },
          { label: "Keys", value: s.keys },
          { label: "Values", value: s.values },
          { label: "Max depth", value: s.depth },
        ],
        summary: "Valid JSON",
      };
    },
    sample: JSON_SAMPLE,
    inputLabel: "JSON",
  }),
  "json-minifier": textTool<{ jsonLines: boolean }>({
    run: minifyJson,
    options: [{ type: "toggle", key: "jsonLines", label: "JSON Lines (one value per line)", default: false }],
    sample: '{\n  "name": "Ann",\n  "tags": [\n    "a",\n    "b"\n  ]\n}',
    output: JSON_OUT,
  }),
  "json-sort-keys": textTool<{ indent: Indent }>({ run: sortJsonKeys, options: [INDENT], sample: JSON_SAMPLE, output: JSON_OUT, wrap: false }),
  "json-flatten": textTool<{ separator: string; arrayStyle: "dot" | "bracket" }>({
    run: (t, o) => JSON.stringify(flatten(parseJson(t), o), null, 2),
    options: [
      { type: "text", key: "separator", label: "Key separator", default: ".", maxLength: 3 },
      {
        type: "select",
        key: "arrayStyle",
        label: "Array indexes",
        segmented: true,
        default: "dot",
        choices: [
          { value: "dot", label: "tags.0" },
          { value: "bracket", label: "tags[0]" },
        ],
      },
    ],
    sample: JSON_SAMPLE,
    output: JSON_OUT,
  }),
  "json-unflatten": textTool<{ separator: string }>({
    run: (t, o) => JSON.stringify(unflatten(parseJson(t), o), null, 2),
    options: [{ type: "text", key: "separator", label: "Key separator", default: ".", maxLength: 3 }],
    sample: '{"owner.team":"tools","owner.active":true,"tags.0":"local","tags[1]":"private"}',
    output: JSON_OUT,
  }),
  "json-to-typescript": textTool<{ rootName: string; useType: boolean; readonly: boolean }>({
    run: jsonToTypescript,
    options: [
      { type: "text", key: "rootName", label: "Root type name", default: "Root", maxLength: 60 },
      { type: "toggle", key: "useType", label: "Use type aliases instead of interfaces", default: false },
      { type: "toggle", key: "readonly", label: "Readonly properties", default: false },
    ],
    sample: '{"id":7,"name":"Ann","email":null,"roles":["admin"],"posts":[{"title":"Hello","draft":true},{"title":"Again"}]}',
    outputLabel: "TypeScript",
    output: { extension: "ts", mime: "text/typescript" },
    wrap: false,
  }),

  "sql-formatter": textTool<{ dialect: SqlDialect; indent: number; keywordCase: "upper" | "lower" | "preserve" }>({
    run: formatSql,
    options: [
      {
        type: "select",
        key: "dialect",
        label: "Dialect",
        default: "sql",
        choices: [
          { value: "sql", label: "Standard SQL" },
          { value: "postgresql", label: "PostgreSQL" },
          { value: "mysql", label: "MySQL" },
          { value: "sqlite", label: "SQLite" },
          { value: "transactsql", label: "SQL Server (T-SQL)" },
          { value: "bigquery", label: "BigQuery" },
          { value: "snowflake", label: "Snowflake" },
        ],
      },
      {
        type: "select",
        key: "keywordCase",
        label: "Keywords",
        segmented: true,
        default: "upper",
        choices: [
          { value: "upper", label: "UPPER" },
          { value: "lower", label: "lower" },
          { value: "preserve", label: "As is" },
        ],
      },
      NUM_INDENT,
    ],
    sample: "select u.id, u.name, count(o.id) as orders from users u left join orders o on o.user_id = u.id where u.active = true group by u.id, u.name having count(o.id) > 3 order by orders desc limit 10;",
    output: { extension: "sql", mime: "application/sql" },
    accept: ".sql,.txt",
    wrap: false,
  }),
  "sql-minifier": textTool({
    run: minifySql,
    sample: "-- Active users\nSELECT id,\n       name\nFROM users /* main table */\nWHERE active = 1\n  AND note <> 'a  --  b';",
    output: { extension: "sql", mime: "application/sql" },
  }),
  "yaml-formatter": textTool<{ indent: number; sortKeys: boolean }>({
    run: formatYaml,
    options: [NUM_INDENT, { type: "toggle", key: "sortKeys", label: "Sort keys", default: false }],
    sample: "server:\n    port:   8080\n    hosts: [a.example.com,   b.example.com]\nname: demo",
    output: { extension: "yaml", mime: "application/yaml" },
    accept: ".yaml,.yml,.txt",
    wrap: false,
  }),
  "yaml-json": textTool<{ direction: "auto" | "yaml-to-json" | "json-to-yaml"; indent: number }>({
    run: convertYamlJson,
    options: [
      {
        type: "select",
        key: "direction",
        label: "Convert",
        default: "auto",
        choices: [
          { value: "auto", label: "Auto-detect" },
          { value: "yaml-to-json", label: "YAML → JSON" },
          { value: "json-to-yaml", label: "JSON → YAML" },
        ],
      },
      NUM_INDENT,
    ],
    sample: "name: demo\nreplicas: 3\nports:\n  - 80\n  - 443\nlabels:\n  tier: web",
    accept: ".yaml,.yml,.json,.txt",
    wrap: false,
  }),
  "xml-formatter": textTool<{ indent: string; collapseEmpty: boolean; minify: boolean }>({
    run: (t, o) => (o.minify ? minifyXml(t) : formatXml(t, o)),
    options: [
      {
        type: "select",
        key: "indent",
        label: "Indentation",
        segmented: true,
        default: "  ",
        choices: [
          { value: "  ", label: "2 spaces" },
          { value: "    ", label: "4 spaces" },
          { value: "\t", label: "Tab" },
        ],
      },
      { type: "toggle", key: "collapseEmpty", label: "Collapse empty elements to <x/>", default: true },
      { type: "toggle", key: "minify", label: "Minify instead", default: false },
    ],
    sample: '<?xml version="1.0"?><catalog><book id="b1"><title>XML Basics</title><price currency="USD">29.99</price></book><book id="b2"><title>Data &amp; You</title><price/></book></catalog>',
    output: { extension: "xml", mime: "application/xml" },
    accept: ".xml,.svg,.rss,.atom,.xsd,.txt",
    wrap: false,
  }),
  "xml-validator": insightTool({
    run: (t) => {
      const r = validateXml(t);
      return {
        metrics: [
          { label: "Status", value: "Well-formed ✓" },
          { label: "Root element", value: `<${r.root}>` },
          { label: "Elements", value: r.elements },
          { label: "Max depth", value: r.depth },
        ],
        summary: "Well-formed XML",
        extra: (
          <p className="p-4 text-[12px] text-ink-3">
            Checks well-formedness (nesting, one root, attributes, escaping). It doesn’t validate against a DTD or XSD schema.
          </p>
        ),
      };
    },
    sample: '<note priority="high"><to>Ann</to><from>Bob</from><body>Ship it &amp; celebrate</body></note>',
    inputLabel: "XML",
  }),
  "css-formatter": textTool<{ indent: number }>({
    run: (t, o) => prettierFormat(t, "css", { tabWidth: o.indent }),
    options: [NUM_INDENT],
    sample: ".card{padding:12px;border:2px solid #111}.card:hover{transform:translate(-1px,-1px)}@media (max-width:600px){.card{padding:8px}}",
    output: { extension: "css", mime: "text/css" },
    accept: ".css,.scss,.less,.txt",
    wrap: false,
    note: "Formatting uses Prettier, which downloads the first time you use this tool.",
  }),
  "css-minifier": textTool<{ keepLicense: boolean }>({
    run: minifyCss,
    options: [{ type: "toggle", key: "keepLicense", label: "Keep /*! license */ comments", default: true }],
    sample: "/* Card */\n.card {\n  padding: 0px 12px;\n  color : #111 ;\n  opacity: 0.5;\n}\n.card:hover { content: \"a ; b\"; }",
    output: { extension: "css", mime: "text/css" },
    accept: ".css,.txt",
  }),
  "html-formatter": textTool<{ indent: number }>({
    run: (t, o) => prettierFormat(t, "html", { tabWidth: o.indent }),
    options: [NUM_INDENT],
    sample: '<!doctype html><html><head><title>Demo</title><style>p{color:red}</style></head><body><main><h1>Hello</h1><p>Some <b>bold</b> text and a <a href="/x">link</a>.</p><ul><li>One</li><li>Two</li></ul></main></body></html>',
    output: { extension: "html", mime: "text/html" },
    accept: ".html,.htm,.txt",
    wrap: false,
    note: "The HTML is formatted as text; it is never rendered or run. Formatting uses Prettier, which downloads on first use.",
  }),
  "html-minifier": textTool<{ removeComments: boolean }>({
    run: minifyHtml,
    options: [{ type: "toggle", key: "removeComments", label: "Remove comments", default: true }],
    sample: "<div class=\"card\">\n  <!-- heading -->\n  <h1>  Title  </h1>\n  <pre>  keep   spacing </pre>\n</div>",
    output: { extension: "html", mime: "text/html" },
    accept: ".html,.htm,.txt",
    note: "Whitespace inside <pre>, <textarea>, <script> and <style> is left as is.",
  }),

  "regex-tester": insightTool<{ pattern: string; flags: string }>({
    run: (input, o) => testRegex(o.pattern, o.flags, input),
    sample: "hello world 42",
    options: [
      { type: "text", key: "pattern", label: "Pattern", default: "\\w+", maxLength: 500 },
      { type: "text", key: "flags", label: "Flags", default: "g", maxLength: 10 },
    ],
  }),
  "regex-match-extractor": textTool<{ pattern: string; flags: string }>({
    run: (input, o) => extractMatches(o.pattern, o.flags, input),
    options: [
      { type: "text", key: "pattern", label: "Pattern", default: "[A-Z]+", maxLength: 500 },
      { type: "text", key: "flags", label: "Flags", default: "g", maxLength: 10 },
    ],
  }),
  "jwt-decoder": JwtDecoderTool,
  "timestamp-converter": textTool<{ mode: string }>({
    run: (input, o) => timestampConvert(o.mode === "now" ? "" : input, o.mode),
    options: [
      {
        type: "select",
        key: "mode",
        label: "Convert",
        default: "to-date",
        segmented: true,
        choices: [
          { value: "to-date", label: "Unix → date" },
          { value: "to-ms", label: "Date → Unix" },
          { value: "now", label: "Now (ms)" },
        ],
      },
    ],
    sample: "1700000000",
  }),
  "url-parser": insightTool({ run: parseUrl, singleLine: true, placeholder: "https://example.com/path?q=1" }),
  "hash-generator": textTool<{ algo: string }>({
    run: async (input, o) => hashText(input, o.algo),
    options: [
      {
        type: "select",
        key: "algo",
        label: "Algorithm",
        default: "sha256",
        choices: [
          { value: "sha1", label: "SHA-1" },
          { value: "sha256", label: "SHA-256" },
          { value: "sha384", label: "SHA-384" },
          { value: "sha512", label: "SHA-512" },
        ],
      },
    ],
    sample: "hello",
  }),
  "diff-checker": textTool<{ right: string }>({
    run: (input, o) => textDiff(input, o.right),
    inputLabel: "Original",
    outputLabel: "Diff",
    options: [{ type: "text", key: "right", label: "Changed text", default: "", maxLength: 2_000_000 }],
  }),
  "query-string-parser": textTool({ run: parseQuery, placeholder: "?a=1&b=two" }),
  "query-string-builder": textTool({
    run: buildQuery,
    placeholder: "a=1\nb=two",
    note: "One key=value pair per line.",
  }),
  "mime-lookup": textTool({
    run: (input) => mimeLookup(input),
    placeholder: "png",
  }),
  ...DEV_MORE_TOOLS,
};
