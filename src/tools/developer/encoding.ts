import { decodeEntities } from "../text/misc";
import { ToolError } from "../types";

const utf8 = new TextEncoder();

/** Decodes UTF-8, failing with a helpful message when the bytes aren't text. */
export function bytesToText(bytes: Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new ToolError("The decoded bytes aren’t valid UTF-8 text. The data may be a binary file rather than text.");
  }
}

/* ---------- Base64 ---------- */

export function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export function base64ToBytes(input: string): Uint8Array<ArrayBuffer> {
  let s = input.replace(/^data:[^,]*;base64,/, "").replace(/\s+/g, "").replace(/-/g, "+").replace(/_/g, "/");
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(s)) {
    const bad = s.match(/[^A-Za-z0-9+/=]/)?.[0];
    throw new ToolError(bad ? `“${bad}” isn’t a Base64 character.` : "Padding (=) can only appear at the end.");
  }
  s = s.replace(/=+$/, "");
  if (s.length % 4 === 1) throw new ToolError("This Base64 is truncated: its length is not valid.");
  s += "=".repeat((4 - (s.length % 4)) % 4);
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function base64Encode(text: string, opts: { urlSafe: boolean; wrap: boolean }): string {
  let s = bytesToBase64(utf8.encode(text));
  if (opts.urlSafe) s = s.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  if (opts.wrap) s = s.replace(/.{76}(?=.)/g, "$&\n");
  return s;
}

export const base64Decode = (text: string) => bytesToText(base64ToBytes(text));

/* ---------- Base32 (RFC 4648) ---------- */

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";

export function base32Encode(bytes: Uint8Array, padding = true): string {
  let out = "";
  let bits = 0;
  let value = 0;
  for (const b of bytes) {
    value = (value << 8) | b;
    bits += 8;
    while (bits >= 5) {
      out += B32[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) out += B32[(value << (5 - bits)) & 31];
  if (padding) while (out.length % 8) out += "=";
  return out;
}

export function base32Decode(input: string): Uint8Array<ArrayBuffer> {
  const s = input.replace(/[\s=-]/g, "").toUpperCase();
  const out: number[] = [];
  let bits = 0;
  let value = 0;
  for (const ch of s) {
    const i = B32.indexOf(ch);
    if (i < 0) throw new ToolError(`“${ch}” isn’t a Base32 character (A–Z and 2–7).`);
    value = (value << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

/* ---------- Hex ---------- */

export function hexEncode(text: string, opts: { separator: string; uppercase: boolean }): string {
  const hex = [...utf8.encode(text)].map((b) => b.toString(16).padStart(2, "0"));
  const s = hex.join(opts.separator);
  return opts.uppercase ? s.toUpperCase() : s;
}

export function hexToBytes(input: string): Uint8Array<ArrayBuffer> {
  const s = input.replace(/0x/gi, "").replace(/[\s:,-]/g, "");
  if (/[^0-9a-f]/i.test(s)) throw new ToolError(`“${s.match(/[^0-9a-f]/i)![0]}” isn’t a hex digit.`);
  if (s.length % 2) throw new ToolError("Hex needs an even number of digits (two per byte).");
  const out = new Uint8Array(s.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(s.slice(i * 2, i * 2 + 2), 16);
  return out;
}

export const hexDecode = (text: string) => bytesToText(hexToBytes(text));

/* ---------- Numeric byte representations ---------- */

export type Radix = 2 | 8 | 10 | 16;
const WIDTH: Record<Radix, number> = { 2: 8, 8: 3, 10: 0, 16: 2 };

export function textToBytesIn(text: string, radix: Radix, separator = " "): string {
  return [...utf8.encode(text)].map((b) => b.toString(radix).padStart(WIDTH[radix], "0")).join(separator);
}

export function bytesInToText(input: string, radix: Radix): string {
  const tokens = input.trim().split(/[\s,]+/).filter(Boolean);
  if (radix === 2 && tokens.length === 1 && tokens[0].length > 8 && tokens[0].length % 8 === 0) {
    tokens.splice(0, 1, ...tokens[0].match(/.{8}/g)!);
  }
  const digits = { 2: /^[01]+$/, 8: /^[0-7]+$/, 10: /^\d+$/, 16: /^[0-9a-f]+$/i }[radix];
  const bytes = tokens.map((t) => {
    if (!digits.test(t)) throw new ToolError(`“${t}” isn’t a valid base-${radix} number.`);
    const n = parseInt(t, radix);
    if (n > 255) throw new ToolError(`${t} is larger than one byte (255).`);
    return n;
  });
  return bytesToText(new Uint8Array(bytes));
}

/** Auto-detects direction: input made only of digits/separators is decoded, anything else encoded. */
export function convertBytes(input: string, radix: Radix, direction: "auto" | "encode" | "decode"): string {
  const looksEncoded = { 2: /^[01\s,]+$/, 8: /^[0-7\s,]+$/, 10: /^[\d\s,]+$/, 16: /^[0-9a-f\s,]+$/i }[radix].test(input.trim());
  const decode = direction === "decode" || (direction === "auto" && looksEncoded && /\s|,/.test(input.trim()));
  return decode ? bytesInToText(input, radix) : textToBytesIn(input, radix);
}

/* ---------- URL ---------- */

export function urlEncode(text: string, opts: { mode: "component" | "uri"; spaceAsPlus: boolean }): string {
  const s = opts.mode === "uri" ? encodeURI(text) : encodeURIComponent(text);
  return opts.spaceAsPlus ? s.replace(/%20/g, "+") : s;
}

export function urlDecode(text: string, opts: { plusAsSpace: boolean }): string {
  const s = opts.plusAsSpace ? text.replace(/\+/g, " ") : text;
  try {
    return decodeURIComponent(s);
  } catch {
    const bad = s.match(/%(?![0-9a-f]{2})|%[0-9a-f]{2}/i)?.[0];
    throw new ToolError(`Invalid percent-encoding${bad ? ` near “${bad}”` : ""}. Every % must be followed by two hex digits forming valid UTF-8.`);
  }
}

/* ---------- HTML entities ---------- */

const NAMED: Record<string, string> = {
  copy: "©", reg: "®", trade: "™", hellip: "…", mdash: "—", ndash: "–", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”",
  laquo: "«", raquo: "»", bull: "•", middot: "·", deg: "°", plusmn: "±", times: "×", divide: "÷", micro: "µ", para: "¶",
  sect: "§", euro: "€", pound: "£", yen: "¥", cent: "¢", frac12: "½", frac14: "¼", frac34: "¾", sup2: "²", sup3: "³",
  larr: "←", rarr: "→", uarr: "↑", darr: "↓", harr: "↔", hearts: "♥", check: "✓", iexcl: "¡", iquest: "¿",
  eacute: "é", egrave: "è", ecirc: "ê", aacute: "á", agrave: "à", acirc: "â", auml: "ä", ouml: "ö", uuml: "ü", szlig: "ß",
  ntilde: "ñ", ccedil: "ç", oacute: "ó", iacute: "í", uacute: "ú", Auml: "Ä", Ouml: "Ö", Uuml: "Ü", Eacute: "É",
  shy: "\u00AD", ensp: "\u2002", emsp: "\u2003", thinsp: "\u2009", zwj: "\u200D", zwnj: "\u200C",
};

export function htmlEncode(text: string, opts: { nonAscii: boolean }): string {
  let s = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  if (opts.nonAscii) s = s.replace(/[^\x00-\x7F]/gu, (c) => `&#${c.codePointAt(0)};`);
  return s;
}

export function htmlDecode(text: string): string {
  return decodeEntities(text.replace(/&([a-z0-9]+);/gi, (m, name: string) => NAMED[name] ?? NAMED[name.toLowerCase()] ?? m));
}

/* ---------- ROT13 / ROT47 ---------- */

export function rot13(text: string): string {
  return text.replace(/[a-z]/gi, (c) => {
    const base = c <= "Z" ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export function rot47(text: string): string {
  return text.replace(/[!-~]/g, (c) => String.fromCharCode(33 + ((c.charCodeAt(0) - 33 + 47) % 94)));
}

/* ---------- Morse ---------- */

const MORSE: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.", G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..",
  M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.", S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..", "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-", "5": ".....", "6": "-....",
  "7": "--...", "8": "---..", "9": "----.", ".": ".-.-.-", ",": "--..--", "?": "..--..", "'": ".----.", "!": "-.-.--",
  "/": "-..-.", "(": "-.--.", ")": "-.--.-", "&": ".-...", ":": "---...", ";": "-.-.-.", "=": "-...-", "+": ".-.-.",
  "-": "-....-", _: "..--.-", '"': ".-..-.", $: "...-..-", "@": ".--.-.",
};
const FROM_MORSE = Object.fromEntries(Object.entries(MORSE).map(([k, v]) => [v, k]));

export function toMorse(text: string): string {
  return text
    .toUpperCase()
    .split("\n")
    .map((line) =>
      line
        .trim()
        .split(/\s+/)
        .map((word) => [...word].map((c) => MORSE[c] ?? "").filter(Boolean).join(" "))
        .filter(Boolean)
        .join(" / "),
    )
    .join("\n");
}

export function fromMorse(code: string): string {
  return code
    .split("\n")
    .map((line) =>
      line
        .trim()
        .split(/\s*[/|]\s*|\s{3,}/)
        .map((word) =>
          word
            .trim()
            .split(/\s+/)
            .filter(Boolean)
            .map((sym) => {
              const s = sym.replace(/[·•]/g, ".").replace(/[−–—_]/g, "-");
              const c = FROM_MORSE[s];
              if (!c) throw new ToolError(`“${sym}” isn’t a Morse code letter.`);
              return c;
            })
            .join(""),
        )
        .join(" "),
    )
    .join("\n");
}

export const isMorse = (s: string) => /^[\s.\-·•−–—_/|]+$/.test(s) && /[.\-·•−]/.test(s);

/* ---------- Unicode ---------- */

export function toCodePoints(text: string, opts: { format: "U+" | "decimal" | "html" }): string {
  return [...text]
    .map((c) => {
      const cp = c.codePointAt(0)!;
      if (opts.format === "decimal") return String(cp);
      if (opts.format === "html") return `&#x${cp.toString(16).toUpperCase()};`;
      return `U+${cp.toString(16).toUpperCase().padStart(4, "0")}`;
    })
    .join(" ");
}

export function fromCodePoints(input: string): string {
  const tokens = input.match(/U\+[0-9a-f]+|&#x[0-9a-f]+;|&#\d+;|0x[0-9a-f]+|\\u\{[0-9a-f]+\}|\\u[0-9a-f]{4}|\d+/gi) ?? [];
  if (!tokens.length) throw new ToolError("No code points found. Use forms like U+1F600, 128512, 0x1F600 or &#x1F600;.");
  return tokens
    .map((t) => {
      const cp = /^\d+$/.test(t)
        ? Number(t)
        : /^&#\d/.test(t)
          ? Number(t.slice(2, -1))
          : parseInt(t.replace(/^(U\+|&#x|0x|\\u\{?)/i, "").replace(/[;}]$/, ""), 16);
      if (!(cp >= 0 && cp <= 0x10ffff)) throw new ToolError(`${t} is outside the Unicode range.`);
      return String.fromCodePoint(cp);
    })
    .join("");
}

export function toUnicodeEscapes(text: string, opts: { style: "js" | "es6" | "python" | "css"; asciiToo: boolean }): string {
  return [...text]
    .map((c) => {
      const cp = c.codePointAt(0)!;
      if (!opts.asciiToo && cp >= 0x20 && cp < 0x7f) return c;
      const hex = cp.toString(16).toUpperCase();
      switch (opts.style) {
        case "es6":
          return `\\u{${hex}}`;
        case "python":
          return cp > 0xffff ? `\\U${hex.padStart(8, "0")}` : `\\u${hex.padStart(4, "0")}`;
        case "css":
          return `\\${hex} `;
        default:
          return c
            .split("")
            .map((u) => `\\u${u.charCodeAt(0).toString(16).toUpperCase().padStart(4, "0")}`)
            .join("");
      }
    })
    .join("");
}

export function fromUnicodeEscapes(text: string): string {
  return text
    .replace(/\\U([0-9a-fA-F]{8})|\\u\{([0-9a-fA-F]{1,6})\}/g, (_, a: string | undefined, b: string | undefined) =>
      String.fromCodePoint(parseInt((a ?? b)!, 16)),
    )
    .replace(/(?:\\u[0-9a-fA-F]{4})+/g, (seq) =>
      String.fromCharCode(...seq.split("\\u").filter(Boolean).map((h) => parseInt(h, 16))),
    );
}

/* ---------- JSON strings & regex ---------- */

export function jsonEscape(text: string, opts: { quotes: boolean }): string {
  const s = JSON.stringify(text);
  return opts.quotes ? s : s.slice(1, -1);
}

export function jsonUnescape(text: string): string {
  const t = text.trim();
  const quoted = t.startsWith('"') && t.endsWith('"') && t.length >= 2 ? t : `"${t.replace(/(?<!\\)"/g, '\\"')}"`;
  try {
    const v: unknown = JSON.parse(quoted);
    if (typeof v !== "string") throw new Error();
    return v;
  } catch {
    throw new ToolError("This isn’t a valid JSON string. Check for stray backslashes or invalid \\u escapes.");
  }
}

export const regexEscape = (text: string) => text.replace(/[.*+?^${}()|[\]\\/-]/g, "\\$&");
