import { diffLines } from "diff";
import { ToolError } from "../types";

export function testRegex(pattern: string, flags: string, input: string) {
  let re: RegExp;
  try {
    re = new RegExp(pattern, flags.replace(/[^dgimsuvy]/g, ""));
  } catch (e) {
    throw new ToolError(e instanceof Error ? e.message : "Invalid regular expression.");
  }
  const matches = [...input.matchAll(re)].map((m) => ({
    match: m[0],
    index: m.index ?? 0,
    groups: m.groups ? JSON.stringify(m.groups) : "",
  }));
  return {
    metrics: [{ label: "Matches", value: matches.length }],
    rows: matches.slice(0, 200).map((m, i) => ({ label: `#${i + 1} @${m.index}`, value: m.match, mono: true })),
    empty: matches.length ? undefined : "No matches.",
    summary: re.flags ? `/${pattern}/${re.flags}` : `/${pattern}/`,
  };
}

export function extractMatches(pattern: string, flags: string, input: string): string {
  const { rows } = testRegex(pattern, flags, input);
  return (rows ?? []).map((r) => r.value).join("\n") || "";
}

function b64urlToBytes(part: string): Uint8Array {
  const pad = part + "=".repeat((4 - (part.length % 4)) % 4);
  const b64 = pad.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

function b64urlJson(part: string): Record<string, unknown> {
  try {
    const raw = new TextDecoder().decode(b64urlToBytes(part));
    const v = JSON.parse(raw);
    if (typeof v !== "object" || v === null || Array.isArray(v)) throw new Error();
    return v as Record<string, unknown>;
  } catch {
    throw new ToolError("JWT segment isn’t valid Base64URL JSON.");
  }
}

function bytesToB64url(buf: ArrayBuffer): string {
  const bin = String.fromCharCode(...new Uint8Array(buf));
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function normalizeB64url(sig: string): string {
  return sig.replace(/=+$/, "");
}

export type JwtExpiry = "none" | "expired" | "valid" | "not-yet";

export interface ParsedJwt {
  token: string;
  headerPart: string;
  payloadPart: string;
  signaturePart?: string;
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  alg?: string;
  expiry: JwtExpiry;
}

export function formatClaimTime(sec: number): string {
  const d = new Date(sec * 1000);
  if (Number.isNaN(d.getTime())) return String(sec);
  const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const unit =
    abs < 60 ? "seconds" : abs < 3600 ? "minutes" : abs < 86400 ? "hours" : abs < 2592000 ? "days" : "months";
  const n =
    abs < 60
      ? abs
      : abs < 3600
        ? Math.round(abs / 60)
        : abs < 86400
          ? Math.round(abs / 3600)
          : abs < 2592000
            ? Math.round(abs / 86400)
            : Math.round(abs / 2592000);
  const rel = diffSec < 0 ? `${n} ${unit} ago` : `in ${n} ${unit}`;
  return `${d.toLocaleString()} (${rel})`;
}

export function jwtExpiryState(payload: Record<string, unknown>): JwtExpiry {
  const now = Date.now() / 1000;
  if (typeof payload.nbf === "number" && payload.nbf > now) return "not-yet";
  if (typeof payload.exp !== "number") return "none";
  return payload.exp < now ? "expired" : "valid";
}

export function parseJwt(token: string): ParsedJwt {
  const t = token.trim().replace(/^Bearer\s+/i, "");
  const parts = t.split(".");
  if (parts.length < 2) throw new ToolError("Paste a JWT with header, payload and optional signature.");
  const [headerPart, payloadPart, signaturePart] = parts;
  const header = b64urlJson(headerPart);
  const payload = b64urlJson(payloadPart);
  const alg = typeof header.alg === "string" ? header.alg : undefined;
  return {
    token: t,
    headerPart,
    payloadPart,
    signaturePart,
    header,
    payload,
    alg,
    expiry: jwtExpiryState(payload),
  };
}

export async function verifyJwtHs256(token: string, secret: string): Promise<boolean> {
  const parts = token.trim().split(".");
  if (parts.length !== 3 || !secret) return false;
  const [header, payload, sig] = parts;
  const parsed = parseJwt(token);
  if (parsed.alg && parsed.alg !== "HS256") return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(`${header}.${payload}`));
  return normalizeB64url(bytesToB64url(mac)) === normalizeB64url(sig);
}

/** Legacy insight shape — still used in tests. */
export function decodeJwt(token: string) {
  const { header, payload, signaturePart, alg, expiry } = parseJwt(token);
  const expiryLabel =
    expiry === "expired" ? "Expired" : expiry === "valid" ? "Not expired" : expiry === "not-yet" ? "Not active yet" : "No exp claim";
  return {
    metrics: [{ label: "Algorithm", value: alg ?? "—" }, { label: "Expiry", value: expiryLabel }],
    rows: [
      { label: "Header", value: JSON.stringify(header, null, 2), mono: true },
      { label: "Payload", value: JSON.stringify(payload, null, 2), mono: true },
      {
        label: "Signature",
        value: signaturePart ? `${signaturePart.slice(0, 32)}… (${signaturePart.length} chars)` : "None",
        mono: true,
      },
    ],
    summary: "Decoded locally — signature not verified.",
  };
}

export function timestampConvert(input: string, mode: string): string {
  const t = input.trim();
  if (mode === "now") return String(Date.now());
  if (mode === "to-date") {
    const n = Number(t);
    if (!Number.isFinite(n)) throw new ToolError("Enter a Unix timestamp in milliseconds or seconds.");
    const ms = n < 1e12 ? n * 1000 : n;
    const d = new Date(ms);
    if (Number.isNaN(d.getTime())) throw new ToolError("That timestamp is out of range.");
    return `${d.toISOString()} (${d.toLocaleString()})`;
  }
  const d = Date.parse(t);
  if (Number.isNaN(d)) throw new ToolError("Enter an ISO date or a string Date.parse understands.");
  return `ms: ${d}\nseconds: ${Math.floor(d / 1000)}`;
}

export function parseUrl(raw: string) {
  let u: URL;
  try {
    u = new URL(raw.trim());
  } catch {
    throw new ToolError("Enter an absolute URL (include https://).");
  }
  const rows = ["protocol", "hostname", "port", "pathname", "search", "hash", "username", "password"].map((k) => ({
    label: k,
    value: String((u as unknown as Record<string, string>)[k] || "—"),
    mono: true,
  }));
  rows.push({ label: "origin", value: u.origin, mono: true });
  if (u.search) {
    for (const [k, v] of u.searchParams) rows.push({ label: `?${k}`, value: v, mono: true });
  }
  return { rows, summary: u.href };
}

export async function hashText(input: string, algo: string): Promise<string> {
  const map: Record<string, string> = { sha1: "SHA-1", sha256: "SHA-256", sha384: "SHA-384", sha512: "SHA-512" };
  const alg = map[algo] ?? "SHA-256";
  const buf = await crypto.subtle.digest(alg, new TextEncoder().encode(input));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function textDiff(a: string, b: string): string {
  const parts = diffLines(a, b);
  return parts.map((p) => `${p.added ? "+" : p.removed ? "-" : " "}${p.value}`).join("");
}

export function parseQuery(q: string): string {
  const s = q.includes("?") ? q.slice(q.indexOf("?") + 1) : q;
  const p = new URLSearchParams(s.startsWith("?") ? s.slice(1) : s);
  const rows = [...p.entries()];
  if (!rows.length) return "No parameters.";
  return rows.map(([k, v]) => `${k}=${v}`).join("\n");
}

export function buildQuery(input: string): string {
  const lines = input.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const p = new URLSearchParams();
  for (const line of lines) {
    const i = line.indexOf("=");
    if (i === -1) p.append(line, "");
    else p.append(line.slice(0, i), line.slice(i + 1));
  }
  return p.toString();
}

const MIME: Record<string, string> = {
  pdf: "application/pdf",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  gif: "image/gif",
  webp: "image/webp",
  svg: "image/svg+xml",
  json: "application/json",
  csv: "text/csv",
  html: "text/html",
  txt: "text/plain",
  zip: "application/zip",
  mp4: "video/mp4",
  mp3: "audio/mpeg",
};

export function mimeLookup(ext: string): string {
  const k = ext.trim().toLowerCase().replace(/^\./, "");
  const mime = MIME[k];
  if (!mime) throw new ToolError(`No common MIME type for “.${k}”.`);
  return mime;
}