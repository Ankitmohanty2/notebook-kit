import { ToolError } from "../types";

export function asciiTable(): string {
  const rows: string[] = ["Dec\tHex\tOct\tBin\tChar"];
  for (let i = 0; i < 128; i++) {
    const c = i >= 32 && i < 127 ? String.fromCharCode(i) : i === 9 ? "TAB" : i === 10 ? "LF" : i === 13 ? "CR" : "·";
    rows.push(`${i}\t0x${i.toString(16).padStart(2, "0")}\t${i.toString(8).padStart(3, "0")}\t${i.toString(2).padStart(8, "0")}\t${c}`);
  }
  return rows.join("\n");
}

export function httpStatusLookup(code: string): string {
  const map: Record<string, string> = {
    "200": "OK", "201": "Created", "204": "No Content", "301": "Moved Permanently", "302": "Found", "304": "Not Modified",
    "400": "Bad Request", "401": "Unauthorized", "403": "Forbidden", "404": "Not Found", "408": "Request Timeout",
    "409": "Conflict", "422": "Unprocessable Entity", "429": "Too Many Requests", "500": "Internal Server Error",
    "502": "Bad Gateway", "503": "Service Unavailable",
  };
  const c = code.trim().replace(/\D/g, "");
  return map[c] ?? "Unknown status — see IANA HTTP Status Code Registry.";
}

export function chmodOctal(r: boolean, w: boolean, x: boolean): string {
  return String((r ? 4 : 0) + (w ? 2 : 0) + (x ? 1 : 0));
}

export function chmodFromTriple(u: string, g: string, o: string) {
  return `${u}${g}${o} (numeric ${parseInt(u, 8) * 64 + parseInt(g, 8) * 8 + parseInt(o, 8)})`;
}

export function parseSemver(v: string) {
  const m = v.trim().match(/^v?(\d+)\.(\d+)\.(\d+)(?:-([\w.-]+))?(?:\+([\w.-]+))?$/);
  if (!m) throw new ToolError("Invalid semver.");
  return { major: +m[1], minor: +m[2], patch: +m[3], prerelease: m[4] ?? "", build: m[5] ?? "" };
}

export function bumpSemver(v: string, part: string) {
  const p = parseSemver(v);
  if (part === "major") return `${p.major + 1}.0.0`;
  if (part === "minor") return `${p.major}.${p.minor + 1}.0`;
  return `${p.major}.${p.minor}.${p.patch + 1}`;
}

export function cronDescribe(expr: string): string {
  const parts = expr.trim().split(/\s+/);
  if (parts.length < 5) throw new ToolError("Need 5 fields: minute hour day month weekday.");
  const [min, hour, dom, mon, dow] = parts;
  return `Runs when minute=${min}, hour=${hour}, day=${dom}, month=${mon}, weekday=${dow} (standard 5-field cron).`;
}

export function conventionalCommit(type: string, scope: string, subject: string, body: string, breaking: string) {
  const line = `${type}${scope ? `(${scope})` : ""}${breaking ? "!" : ""}: ${subject}`;
  const rest = [body, breaking ? `BREAKING CHANGE: ${breaking}` : ""].filter(Boolean).join("\n\n");
  return rest ? `${line}\n\n${rest}` : line;
}

export function gitBranchName(text: string) {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48) || "branch";
}

export function githubUrlParse(url: string) {
  const u = new URL(url.trim());
  const parts = u.pathname.split("/").filter(Boolean);
  if (u.hostname !== "github.com" || parts.length < 2) throw new ToolError("Paste a github.com owner/repo URL.");
  return `Owner: ${parts[0]}\nRepo: ${parts[1]}\nType: ${parts[2] ?? "repo"}\nPath: ${parts.slice(2).join("/") || "—"}`;
}

export function gitignoreTemplate(kind: string) {
  const base = ["node_modules/", ".env", ".DS_Store", "dist/", "build/"];
  if (kind === "node") return [...base, "npm-debug.log*", ".next/", "coverage/"].join("\n");
  if (kind === "python") return ["__pycache__/", "*.py[cod]", ".venv/", ".env", "dist/"].join("\n");
  return base.join("\n");
}

export function curlGenerate(method: string, url: string, body: string) {
  const m = method.toUpperCase();
  let cmd = `curl -X ${m} ${JSON.stringify(url)}`;
  if (body.trim()) cmd += ` -H "Content-Type: application/json" -d ${JSON.stringify(body)}`;
  return cmd;
}

export function fetchGenerate(method: string, url: string, body: string) {
  const init: string[] = [`method: "${method.toUpperCase()}"`];
  if (body.trim()) init.push(`headers: { "Content-Type": "application/json" }`, `body: JSON.stringify(${body || "{}"})`);
  return `const res = await fetch(${JSON.stringify(url)}, {\n  ${init.join(",\n  ")}\n});\nconst data = await res.json();`;
}

export function axiosGenerate(method: string, url: string, body: string) {
  const data = body.trim() ? `, data: ${body}` : "";
  return `import axios from "axios";\n\nconst res = await axios.${method.toLowerCase()}(${JSON.stringify(url)}${data});\nconsole.log(res.data);`;
}

export function httpieGenerate(method: string, url: string, body: string) {
  return body.trim() ? `http ${method} ${url} <<< '${body.replace(/'/g, "'\\''")}'` : `http ${method} ${url}`;
}

export function jsonPathGet(json: string, path: string): string {
  const data = JSON.parse(json);
  const key = path.replace(/^\$\.?/, "").split(".");
  let cur: unknown = data;
  for (const k of key) {
    if (k.includes("[") && k.includes("]")) {
      const [prop, idx] = k.split("[");
      const i = Number(idx.replace("]", ""));
      cur = prop ? (cur as Record<string, unknown>)[prop] : cur;
      cur = Array.isArray(cur) ? cur[i] : undefined;
    } else cur = (cur as Record<string, unknown>)?.[k];
  }
  return JSON.stringify(cur, null, 2);
}

export function sqlInsert(table: string, json: string) {
  const rows = JSON.parse(json) as Record<string, unknown>[];
  if (!Array.isArray(rows)) throw new ToolError("JSON must be an array of objects.");
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))];
  const lines = rows.map((r) => {
    const vals = cols.map((c) => {
      const v = r[c];
      if (v == null) return "NULL";
      if (typeof v === "number") return String(v);
      return `'${String(v).replace(/'/g, "''")}'`;
    });
    return `INSERT INTO ${table} (${cols.join(", ")}) VALUES (${vals.join(", ")});`;
  });
  return lines.join("\n");
}

export function sqlInList(values: string) {
  const items = values.split(/[\n,]+/).map((s) => s.trim()).filter(Boolean);
  return items.map((v) => `'${v.replace(/'/g, "''")}'`).join(", ");
}

export function csvToSqlInsert(csv: string, table: string) {
  const lines = csv.trim().split(/\r?\n/);
  if (lines.length < 2) throw new ToolError("Need header + rows.");
  const headers = lines[0].split(",");
  return lines.slice(1).map((line) => {
    const vals = line.split(",").map((v) => `'${v.trim().replace(/'/g, "''")}'`);
    return `INSERT INTO ${table} (${headers.join(", ")}) VALUES (${vals.join(", ")});`;
  }).join("\n");
}

export function mockJson(rows: number) {
  return JSON.stringify(
    Array.from({ length: rows }, (_, i) => ({ id: i + 1, name: `User ${i + 1}`, email: `user${i + 1}@example.com`, active: i % 2 === 0 })),
    null,
    2,
  );
}

export function mockCsv(rows: number) {
  const head = "id,name,email";
  const body = Array.from({ length: rows }, (_, i) => `${i + 1},User ${i + 1},user${i + 1}@example.com`).join("\n");
  return `${head}\n${body}`;
}

export function regexSplit(pattern: string, input: string) {
  const re = new RegExp(pattern);
  return input.split(re).join("\n---\n");
}

export function unicodeInspect(text: string) {
  return [...text].map((ch) => `${ch}\tU+${ch.codePointAt(0)!.toString(16).toUpperCase().padStart(4, "0")}\t${ch.codePointAt(0)}`).join("\n");
}

export function utmBuild(url: string, source: string, medium: string, campaign: string) {
  const u = new URL(url);
  if (source) u.searchParams.set("utm_source", source);
  if (medium) u.searchParams.set("utm_medium", medium);
  if (campaign) u.searchParams.set("utm_campaign", campaign);
  return u.toString();
}

export function utmClean(url: string) {
  const u = new URL(url);
  [...u.searchParams.keys()].filter((k) => k.startsWith("utm_")).forEach((k) => u.searchParams.delete(k));
  return u.toString();
}

export function urlClean(url: string) {
  const u = new URL(url);
  u.hash = "";
  return u.toString();
}

function ipToLong(ip: string) {
  const p = ip.split(".").map(Number);
  if (p.length !== 4 || p.some((n) => n < 0 || n > 255)) throw new ToolError("Invalid IPv4.");
  return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
}

export function subnetCalc(cidr: string) {
  const [ip, bitsStr] = cidr.split("/");
  const bits = Number(bitsStr);
  if (bits < 0 || bits > 32) throw new ToolError("Invalid prefix.");
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  const base = ipToLong(ip) & mask;
  const broadcast = base | (~mask >>> 0);
  const hosts = bits >= 31 ? 0 : broadcast - base - 1;
  const fmt = (n: number) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255)).join(".");
  return `Network: ${fmt(base)}/${bits}\nMask: ${fmt(mask)}\nBroadcast: ${fmt(broadcast)}\nUsable hosts: ${hosts}`;
}

export function ipRangeToCidr(start: string, end: string) {
  const a = ipToLong(start);
  const b = ipToLong(end);
  if (b < a) throw new ToolError("End before start.");
  return `${start} – ${end} spans ${b - a + 1} addresses (aggregate manually for smallest CIDR list).`;
}

export function ipv6Expand(addr: string) {
  return addr.includes(":")
    ? addr
        .split("::")
        .map((p, i, arr) => {
          if (i === 1 && arr.length === 2) {
            const left = arr[0].split(":").filter(Boolean);
            const right = arr[1].split(":").filter(Boolean);
            const fill = 8 - left.length - right.length;
            return [...left, ...Array(fill).fill("0"), ...right].join(":");
          }
          return p;
        })
        .join("")
    : addr;
}

export async function jwtGenerate(payload: string, secret: string, alg: string) {
  const header = btoa(JSON.stringify({ alg, typ: "JWT" })).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const body = btoa(payload).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (alg === "none") return `${header}.${body}.`;
  if (alg === "HS256" && secret) {
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${body}`));
    const sigB64 = btoa(String.fromCharCode(...new Uint8Array(sig))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
    return `${header}.${body}.${sigB64}`;
  }
  throw new ToolError("Choose none or HS256 with a secret.");
}