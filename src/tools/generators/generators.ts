import { randomBytes, randomFrom, randomInt, randomString, shuffle } from "@/lib/random";
import { bytesToBase64 } from "../developer/encoding";
import { ToolError } from "../types";

export const CHARSETS = {
  upper: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lower: "abcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  symbols: "!@#$%^&*()-_=+[]{};:,.?/~",
} as const;

const AMBIGUOUS = /[Il1O0o|`'"]/g;

export type PasswordOptions = {
  length: number;
  upper: boolean;
  lower: boolean;
  digits: boolean;
  symbols: boolean;
  avoidAmbiguous: boolean;
};

function pools(o: PasswordOptions): string[] {
  const picked = (["upper", "lower", "digits", "symbols"] as const)
    .filter((k) => o[k])
    .map((k) => (o.avoidAmbiguous ? CHARSETS[k].replace(AMBIGUOUS, "") : CHARSETS[k]));
  if (!picked.length) throw new ToolError("Choose at least one character type.");
  return picked;
}

/** Password containing at least one character from every selected set. */
export function password(o: PasswordOptions): string {
  const sets = pools(o);
  const length = Math.round(o.length);
  if (!(length >= sets.length && length <= 1024)) throw new ToolError(`Length must be between ${sets.length} and 1024.`);
  const all = sets.join("");
  const chars = sets.map((s) => randomFrom([...s]));
  while (chars.length < length) chars.push(all[randomInt(all.length)]);
  return shuffle(chars).join("");
}

/** Entropy in bits of a uniformly random string. */
export function entropyBits(length: number, poolSize: number): number {
  return poolSize > 1 ? length * Math.log2(poolSize) : 0;
}

export function passwordEntropy(o: PasswordOptions): number {
  return entropyBits(o.length, pools(o).join("").length);
}

export function strengthLabel(bits: number): string {
  if (bits < 40) return "Weak";
  if (bits < 60) return "Fair";
  if (bits < 80) return "Strong";
  return "Very strong";
}

export type PassphraseOptions = {
  words: number;
  separator: string;
  capitalize: boolean;
  addNumber: boolean;
};

export function passphrase(list: readonly string[], o: PassphraseOptions): string {
  const n = Math.round(o.words);
  if (!(n >= 2 && n <= 20)) throw new ToolError("Use between 2 and 20 words.");
  const words = Array.from({ length: n }, () => {
    const w = list[randomInt(list.length)];
    return o.capitalize ? w[0].toUpperCase() + w.slice(1) : w;
  });
  if (o.addNumber) {
    const i = randomInt(words.length);
    words[i] += String(randomInt(10));
  }
  return words.join(o.separator);
}

export function passphraseEntropy(listSize: number, o: PassphraseOptions): number {
  return o.words * Math.log2(listSize) + (o.addNumber ? Math.log2(10) + Math.log2(o.words) : 0);
}

/** Numeric PIN; optionally rejects all-same digits and straight runs like 1234 or 9876. */
export function pin(length: number, avoidTrivial: boolean): string {
  const n = Math.round(length);
  if (!(n >= 3 && n <= 32)) throw new ToolError("PIN length must be between 3 and 32.");
  for (;;) {
    const p = randomString(n, CHARSETS.digits);
    if (!avoidTrivial || !isTrivialPin(p)) return p;
  }
}

export function isTrivialPin(p: string): boolean {
  if (/^(\d)\1+$/.test(p)) return true;
  const d = [...p].map(Number);
  const step = d[1] - d[0];
  return Math.abs(step) === 1 && d.every((x, i) => i === 0 || x - d[i - 1] === step);
}

export const ALPHABETS = {
  alphanumeric: CHARSETS.upper + CHARSETS.lower + CHARSETS.digits,
  letters: CHARSETS.upper + CHARSETS.lower,
  lowercase: CHARSETS.lower + CHARSETS.digits,
  digits: CHARSETS.digits,
  hex: "0123456789abcdef",
  urlSafe: CHARSETS.upper + CHARSETS.lower + CHARSETS.digits + "_-",
} as const;

export function randomText(length: number, alphabet: string): string {
  const n = Math.round(length);
  const unique = [...new Set(alphabet)].join("");
  if (unique.length < 2) throw new ToolError("The alphabet needs at least two different characters.");
  if (!(n >= 1 && n <= 10000)) throw new ToolError("Length must be between 1 and 10,000.");
  return randomString(n, unique);
}

export function randomHex(bytes: number, uppercase = false): string {
  const hex = [...randomBytes(checkBytes(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
  return uppercase ? hex.toUpperCase() : hex;
}

export function randomBase64(bytes: number, urlSafe: boolean): string {
  const b64 = bytesToBase64(randomBytes(checkBytes(bytes)));
  return urlSafe ? b64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "") : b64;
}

function checkBytes(n: number): number {
  const b = Math.round(n);
  if (!(b >= 1 && b <= 4096)) throw new ToolError("Byte count must be between 1 and 4096.");
  return b;
}

/* ---------- UUID / Nano ID ---------- */

export function uuidV4(): string {
  const b = randomBytes(16);
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  return formatUuid(b);
}

/** UUID v7: 48-bit Unix milliseconds followed by random bits (RFC 9562). */
export function uuidV7(now = Date.now()): string {
  const b = randomBytes(16);
  let ms = now;
  for (let i = 5; i >= 0; i--) {
    b[i] = ms % 256;
    ms = Math.floor(ms / 256);
  }
  b[6] = (b[6] & 0x0f) | 0x70;
  b[8] = (b[8] & 0x3f) | 0x80;
  return formatUuid(b);
}

function formatUuid(b: Uint8Array): string {
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function nanoid(size: number, alphabet: string = ALPHABETS.urlSafe): string {
  return randomText(size, alphabet);
}

/** Probability-based estimate of IDs needed for a 1% collision chance. */
export function idsForOnePercentCollision(alphabetSize: number, size: number): number {
  const bits = size * Math.log2(alphabetSize);
  return Math.sqrt(2 * 2 ** bits * -Math.log(1 - 0.01));
}

/* ---------- Numbers and picks ---------- */

export function randomNumbers(o: { min: number; max: number; count: number; unique: boolean; sort: boolean }): number[] {
  const min = Math.ceil(o.min);
  const max = Math.floor(o.max);
  const count = Math.round(o.count);
  if (![min, max, count].every(Number.isFinite)) throw new ToolError("Enter whole numbers for minimum, maximum and count.");
  if (min > max) throw new ToolError("Minimum must not be larger than maximum.");
  if (max - min + 1 > 2 ** 32) throw new ToolError("The range can span at most 4,294,967,296 numbers.");
  if (!(count >= 1 && count <= 10000)) throw new ToolError("Count must be between 1 and 10,000.");
  const span = max - min + 1;
  if (o.unique && count > span) throw new ToolError(`Only ${span} unique numbers exist between ${min} and ${max}.`);
  const out: number[] = [];
  const seen = new Set<number>();
  while (out.length < count) {
    const n = min + randomInt(span);
    if (o.unique) {
      if (seen.has(n)) continue;
      seen.add(n);
    }
    out.push(n);
  }
  return o.sort ? out.sort((a, b) => a - b) : out;
}

/** Picks `count` distinct entries (by position) from a list of lines. */
export function pickFromList(input: string, count: number, unique: boolean): string[] {
  const items = input
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!items.length) throw new ToolError("Add at least one entry, one per line.");
  const n = Math.round(count);
  if (!(n >= 1 && n <= 1000)) throw new ToolError("Pick between 1 and 1,000 entries.");
  if (!unique) return Array.from({ length: n }, () => randomFrom(items));
  if (n > items.length) throw new ToolError(`The list only has ${items.length} ${items.length === 1 ? "entry" : "entries"}.`);
  return shuffle(items).slice(0, n);
}

/* ---------- Lorem ipsum ---------- */

const LOREM_WORDS =
  "lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum".split(
    " ",
  );

function sentence(): string {
  const n = 6 + randomInt(10);
  const words = Array.from({ length: n }, () => randomFrom(LOREM_WORDS));
  if (n > 9) words[3 + randomInt(n - 6)] += ",";
  const s = words.join(" ");
  return `${s[0].toUpperCase()}${s.slice(1)}.`;
}

export function lorem(o: { unit: "paragraphs" | "sentences" | "words"; count: number; startWithLorem: boolean }): string {
  const n = Math.round(o.count);
  if (!(n >= 1 && n <= 500)) throw new ToolError("Count must be between 1 and 500.");
  const start = "Lorem ipsum dolor sit amet, consectetur adipiscing elit.";
  if (o.unit === "words") {
    const words = Array.from({ length: n }, () => randomFrom(LOREM_WORDS));
    if (o.startWithLorem) words.splice(0, Math.min(n, 2), ...["Lorem", "ipsum"].slice(0, n));
    return words.join(" ");
  }
  if (o.unit === "sentences") {
    const s = Array.from({ length: n }, sentence);
    if (o.startWithLorem) s[0] = start;
    return s.join(" ");
  }
  const paras = Array.from({ length: n }, () => Array.from({ length: 4 + randomInt(4) }, sentence).join(" "));
  if (o.startWithLorem) paras[0] = `${start} ${paras[0]}`;
  return paras.join("\n\n");
}
