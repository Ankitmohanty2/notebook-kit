"use client";

import { useState } from "react";
import { insightTool } from "../shared/insight-tool";
import { textTool } from "../shared/text-tool";
import type { ToolComponent } from "../types";
import {
  asciiTable,
  axiosGenerate,
  bumpSemver,
  chmodFromTriple,
  conventionalCommit,
  cronDescribe,
  csvToSqlInsert,
  curlGenerate,
  fetchGenerate,
  gitBranchName,
  githubUrlParse,
  gitignoreTemplate,
  httpieGenerate,
  httpStatusLookup,
  ipRangeToCidr,
  ipv6Expand,
  jsonPathGet,
  jwtGenerate,
  mockCsv,
  mockJson,
  parseSemver,
  regexSplit,
  sqlInList,
  sqlInsert,
  subnetCalc,
  unicodeInspect,
  urlClean,
  utmBuild,
  utmClean,
} from "./dev-more";

const req = (method = "GET") =>
  ({
    type: "select",
    key: "method",
    label: "Method",
    default: method,
    choices: ["GET", "POST", "PUT", "PATCH", "DELETE"].map((v) => ({ value: v, label: v })),
  }) as const;

const url = { type: "text", key: "url", label: "URL", default: "https://api.example.com" } as const;
const body = { type: "text", key: "body", label: "JSON body", default: "{}" } as const;

export const DEV_MORE_TOOLS: Record<string, ToolComponent> = {
  "ascii-table": textTool({ run: () => asciiTable(), inputLabel: "Reference", outputLabel: "Table", sample: " " }),
  "http-status": textTool({ run: httpStatusLookup, placeholder: "404" }),
  "chmod-calculator": textTool({
    run: (_t, o) => chmodFromTriple(String(o.u), String(o.g), String(o.o)),
    options: [
      { type: "text", key: "u", label: "User (octal digit)", default: "7" },
      { type: "text", key: "g", label: "Group", default: "5" },
      { type: "text", key: "o", label: "Other", default: "5" },
    ],
  }),
  "semver-parser": textTool({ run: (v) => JSON.stringify(parseSemver(v), null, 2), placeholder: "1.2.3-beta.1" }),
  "semver-calculator": textTool({
    run: (v, o) => bumpSemver(v, String(o.part)),
    options: [{ type: "select", key: "part", label: "Bump", default: "patch", choices: [{ value: "major", label: "Major" }, { value: "minor", label: "Minor" }, { value: "patch", label: "Patch" }] }],
    placeholder: "1.2.3",
  }),
  "cron-helper": textTool({ run: cronDescribe, placeholder: "0 9 * * 1-5" }),
  "conventional-commit": textTool({
    run: (_t, o) => conventionalCommit(String(o.type), String(o.scope), String(o.subject), String(o.body), String(o.breaking)),
    options: [
      { type: "text", key: "type", label: "Type", default: "feat" },
      { type: "text", key: "scope", label: "Scope", default: "api" },
      { type: "text", key: "subject", label: "Subject", default: "add endpoint" },
      { type: "text", key: "body", label: "Body", default: "" },
      { type: "text", key: "breaking", label: "Breaking", default: "" },
    ],
    inputLabel: "Options",
    sample: " ",
  }),
  "git-branch-name": textTool({ run: gitBranchName, placeholder: "Fix login bug" }),
  "github-url-parser": textTool({ run: githubUrlParse, placeholder: "https://github.com/org/repo" }),
  "gitignore-generator": textTool({
    run: (_t, o) => gitignoreTemplate(String(o.kind)),
    options: [{ type: "select", key: "kind", label: "Stack", default: "node", choices: [{ value: "node", label: "Node" }, { value: "python", label: "Python" }, { value: "generic", label: "Generic" }] }],
    sample: " ",
  }),
  "curl-generator": textTool({ run: (t, o) => curlGenerate(String(o.method), String(o.url || t), String(o.body)), options: [req(), url, body], placeholder: "https://example.com" }),
  "fetch-generator": textTool({ run: (t, o) => fetchGenerate(String(o.method), String(o.url || t), String(o.body)), options: [req(), url, body] }),
  "axios-generator": textTool({ run: (t, o) => axiosGenerate(String(o.method), String(o.url || t), String(o.body)), options: [req(), url, body] }),
  "httpie-generator": textTool({ run: (t, o) => httpieGenerate(String(o.method), String(o.url || t), String(o.body)), options: [req(), url, body] }),
  "json-path": textTool({ run: (json, o) => jsonPathGet(json, String(o.path)), options: [{ type: "text", key: "path", label: "Path", default: "$.items[0].id" }], sample: '{"items":[{"id":1}]}' }),
  "json-to-sql": textTool({ run: (j, o) => sqlInsert(String(o.table), j), options: [{ type: "text", key: "table", label: "Table", default: "users" }], sample: '[{"id":1,"name":"Ada"}]' }),
  "csv-to-sql": textTool({ run: (csv, o) => csvToSqlInsert(csv, String(o.table)), options: [{ type: "text", key: "table", label: "Table", default: "data" }], sample: "id,name\n1,Ada" }),
  "sql-in-clause": textTool({ run: sqlInList, placeholder: "a\nb\nc", note: "One value per line." }),
  "sql-insert-generator": textTool({ run: (j, o) => sqlInsert(String(o.table), j), options: [{ type: "text", key: "table", label: "Table", default: "items" }], sample: '[{"sku":"X1"}]' }),
  "mock-json": textTool({ run: (_t, o) => mockJson(Number(o.rows)), options: [{ type: "slider", key: "rows", label: "Rows", default: 5, min: 1, max: 50 }], sample: " " }),
  "mock-csv": textTool({ run: (_t, o) => mockCsv(Number(o.rows)), options: [{ type: "slider", key: "rows", label: "Rows", default: 5, min: 1, max: 100 }], sample: " " }),
  "mock-data-generator": textTool({ run: (_t, o) => mockJson(Number(o.rows)), options: [{ type: "slider", key: "rows", label: "Rows", default: 10, min: 1, max: 100 }], sample: " " }),
  "regex-splitter": textTool({ run: (t, o) => regexSplit(String(o.pattern), t), options: [{ type: "text", key: "pattern", label: "Regex", default: "\\s+" }], sample: "one two\nthree" }),
  "unicode-inspector": textTool({ run: unicodeInspect, sample: "Hello 🌍" }),
  "utm-builder": textTool({
    run: (urlStr, o) => utmBuild(urlStr, String(o.source), String(o.medium), String(o.campaign)),
    options: [
      { type: "text", key: "source", label: "utm_source", default: "newsletter" },
      { type: "text", key: "medium", label: "utm_medium", default: "email" },
      { type: "text", key: "campaign", label: "utm_campaign", default: "launch" },
    ],
    placeholder: "https://example.com/page",
  }),
  "utm-cleaner": textTool({ run: utmClean, placeholder: "https://example.com?utm_source=x" }),
  "url-cleaner": textTool({ run: urlClean, placeholder: "https://example.com/path?utm_source=x#frag" }),
  "subnet-calculator": textTool({ run: subnetCalc, placeholder: "10.0.0.0/24" }),
  "ip-range-to-cidr": textTool({
    run: (t, o) => ipRangeToCidr(String(o.start || t.split(/\s+/)[0]), String(o.end || t.split(/\s+/)[1] || "")),
    options: [
      { type: "text", key: "start", label: "Start", default: "10.0.0.1" },
      { type: "text", key: "end", label: "End", default: "10.0.0.50" },
    ],
  }),
  "ipv6-calculator": textTool({ run: ipv6Expand, placeholder: "2001:db8::1" }),
  "jwt-generator": textTool({
    run: async (payload, o) => jwtGenerate(payload || "{}", String(o.secret), String(o.alg)),
    options: [
      { type: "select", key: "alg", label: "Algorithm", default: "HS256", choices: [{ value: "HS256", label: "HS256" }, { value: "none", label: "none" }] },
      { type: "text", key: "secret", label: "Secret", default: "dev-secret" },
    ],
    sample: '{"sub":"user"}',
  }),
  "browser-info": insightTool({
    allowEmpty: true,
    run: () => ({
      rows: typeof navigator !== "undefined"
        ? [
            { label: "User agent", value: navigator.userAgent, mono: true },
            { label: "Language", value: navigator.language },
            { label: "Platform", value: navigator.platform },
          ]
        : [{ label: "Note", value: "Run in browser." }],
    }),
  }),
  "http-headers-reference": textTool({
    run: () =>
      [
        "Content-Type: media type of the body",
        "Authorization: credentials (Bearer, Basic)",
        "Cache-Control: caching directives",
        "ETag: entity tag for conditional requests",
      ].join("\n"),
    sample: " ",
  }),
  "http-client": textTool({
    run: async (urlStr, o) => {
      const res = await fetch(String(o.url || urlStr), { method: String(o.method) });
      const text = await res.text();
      return `${res.status} ${res.statusText}\n\n${text.slice(0, 8000)}`;
    },
    options: [req(), url],
    note: "Subject to CORS — only same-origin or permissive APIs respond.",
    placeholder: "https://api.github.com",
  }),
  "git-commands": textTool({
    run: () =>
      [
        "git status",
        "git pull --rebase",
        "git add -p && git commit -m \"msg\"",
        "git restore --staged .",
        "git reflog",
      ].join("\n"),
    sample: " ",
  }),
  "regex-library": textTool({
    run: () =>
      [
        "Email: [A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}",
        "URL: https?:\\/\\/[^\\s]+",
        "Date ISO: \\d{4}-\\d{2}-\\d{2}",
      ].join("\n"),
    sample: " ",
  }),
  "cidr-splitter": textTool({ run: subnetCalc, placeholder: "192.168.0.0/22", note: "Enter parent CIDR; equal child subnets use standard mask math." }),
  "ip-converter": textTool({ run: (ip) => subnetCalc(`${ip.trim()}/24`), placeholder: "192.168.1.10" }),
  "curl-converter": textTool({
    run: (curl) => {
      const m = curl.match(/curl\s+(?:-X\s+(\w+)\s+)?['"]?([^'"\s]+)/i);
      return m ? fetchGenerate(m[1] ?? "GET", m[2], "") : "Paste a curl command.";
    },
    placeholder: "curl https://api.example.com",
  }),
  "css-playground": textTool({
    run: (css) => `<!DOCTYPE html><html><head><style>${css}</style></head><body><p class="demo">Preview</p></body></html>`,
    sample: "p.demo { color: teal; font-size: 20px; }",
    output: { extension: "html", mime: "text/html" },
    renderExtra: (html) => <iframe title="preview" className="m-4 h-64 w-[calc(100%-2rem)] border-2 border-line-soft" sandbox="" srcDoc={html} />,
  }),
  "html-playground": textTool({
    run: (html) => html,
    sample: "<h1>Hello</h1>",
    output: { extension: "html", mime: "text/html" },
    renderExtra: (html) => <iframe title="preview" className="m-4 h-64 w-[calc(100%-2rem)] border-2 border-line-soft" sandbox="" srcDoc={html} />,
  }),
  "javascript-playground": textTool({
    run: (code) => {
      try {
        // eslint-disable-next-line no-new-func
        const fn = new Function(`"use strict"; return (${code});`);
        return JSON.stringify(fn(), null, 2);
      } catch (e) {
        return e instanceof Error ? e.message : String(e);
      }
    },
    sample: "() => ({ ok: true })",
    note: "Expressions only; no DOM or fetch.",
  }),
  "code-to-image": textTool({
    run: (code) =>
      `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="${Math.max(120, code.split("\n").length * 20)}"><rect fill="#1e1e1e" width="100%" height="100%"/><text x="16" y="24" fill="#d4d4d4" font-family="monospace" font-size="14">${code.replace(/&/g, "&amp;").replace(/</g, "&lt;").split("\n").map((l, i) => `<tspan x="16" dy="${i ? 18 : 0}">${l}</tspan>`).join("")}</text></svg>`,
    sample: "console.log('hi')",
    output: { extension: "svg", mime: "image/svg+xml" },
  }),
  "keyboard-tester": textTool({
    run: () => "Use the preview pane — press keys on the page.",
    note: "Open tool in browser and press keys; key events are shown below.",
    renderExtra: () => <KeyTester />,
  }),
  "user-agent": textTool({
    run: (ua) => (ua || (typeof navigator !== "undefined" ? navigator.userAgent : "")).split(/(?=\w+\/)/).join("\n"),
    placeholder: "Mozilla/5.0…",
  }),
};

function KeyTester() {
  const [last, setLast] = useState("");
  return (
    <div
      tabIndex={0}
      role="textbox"
      className="m-4 rounded border-2 border-dashed border-line-soft p-6 outline-none"
      onKeyDown={(e) => setLast(`${e.key} | code=${e.code} | ctrl=${e.ctrlKey} alt=${e.altKey} shift=${e.shiftKey}`)}
    >
      <p className="text-[13px] text-ink-2">Click here and press keys.</p>
      {last ? <p className="mt-2 font-mono text-[12px]">{last}</p> : null}
    </div>
  );
}