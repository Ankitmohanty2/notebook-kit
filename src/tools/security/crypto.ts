import { ToolError } from "../types";

const enc = new TextEncoder();
const dec = new TextDecoder();

async function deriveKey(password: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as Uint8Array<ArrayBuffer>, iterations: 210_000, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

function b64(bytes: Uint8Array) {
  return btoa(String.fromCharCode(...bytes));
}

function fromB64(s: string): Uint8Array {
  const bin = atob(s.trim());
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

export async function encryptText(plain: string, password: string): Promise<string> {
  if (!password) throw new ToolError("Enter a password.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, enc.encode(plain) as Uint8Array<ArrayBuffer>);
  return ["v1", b64(salt), b64(iv), b64(new Uint8Array(cipher))].join(".");
}

export async function decryptText(blob: string, password: string): Promise<string> {
  const parts = blob.trim().split(".");
  if (parts.length !== 4 || parts[0] !== "v1") throw new ToolError("Paste output from Encrypt Text (v1.salt.iv.cipher).");
  if (!password) throw new ToolError("Enter the password.");
  const salt = fromB64(parts[1]);
  const iv = fromB64(parts[2]);
  const data = fromB64(parts[3]);
  const key = await deriveKey(password, salt);
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as Uint8Array<ArrayBuffer> },
      key,
      data as Uint8Array<ArrayBuffer>,
    );
    return dec.decode(plain);
  } catch {
    throw new ToolError("Wrong password or corrupted data.");
  }
}

export async function encryptFile(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  if (!password) throw new ToolError("Enter a password.");
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(password, salt);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, bytes as Uint8Array<ArrayBuffer>);
  const magic = enc.encode("NBKENC1\0");
  const out = new Uint8Array(magic.length + salt.length + iv.length + cipher.byteLength);
  out.set(magic, 0);
  out.set(salt, magic.length);
  out.set(iv, magic.length + salt.length);
  out.set(new Uint8Array(cipher), magic.length + salt.length + iv.length);
  return out;
}

export async function decryptFile(bytes: Uint8Array, password: string): Promise<Uint8Array> {
  const magic = enc.encode("NBKENC1\0");
  if (bytes.length < magic.length + 28) throw new ToolError("Not a Notebook Kit .enc file.");
  for (let i = 0; i < magic.length; i++) if (bytes[i] !== magic[i]) throw new ToolError("Not a Notebook Kit .enc file.");
  const salt = bytes.slice(magic.length, magic.length + 16);
  const iv = bytes.slice(magic.length + 16, magic.length + 28);
  const data = bytes.slice(magic.length + 28);
  const key = await deriveKey(password, salt);
  try {
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: iv as Uint8Array<ArrayBuffer> },
      key,
      data as Uint8Array<ArrayBuffer>,
    );
    return new Uint8Array(plain);
  } catch {
    throw new ToolError("Wrong password or file is corrupted.");
  }
}

export async function fileHash(bytes: Uint8Array, algo: string): Promise<string> {
  const map: Record<string, string> = { sha1: "SHA-1", sha256: "SHA-256", sha384: "SHA-384", sha512: "SHA-512" };
  const alg = map[algo] ?? "SHA-256";
  const buf = await crypto.subtle.digest(alg, bytes as Uint8Array<ArrayBuffer>);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** RFC 6238 TOTP (6 digits, 30s). */
export async function totpCode(secretB32: string, timeStep = 30): Promise<string> {
  const secret = base32Decode(secretB32.replace(/\s+/g, "").toUpperCase());
  const counter = Math.floor(Date.now() / 1000 / timeStep);
  const ctr = new ArrayBuffer(8);
  const view = new DataView(ctr);
  view.setUint32(4, counter, false);
  const key = await crypto.subtle.importKey("raw", secret as Uint8Array<ArrayBuffer>, { name: "HMAC", hash: "SHA-1" }, false, ["sign"]);
  const mac = new Uint8Array(await crypto.subtle.sign("HMAC", key, ctr));
  const off = mac[mac.length - 1] & 0x0f;
  const code = ((mac[off] & 0x7f) << 24) | (mac[off + 1] << 16) | (mac[off + 2] << 8) | mac[off + 3];
  return String(code % 1_000_000).padStart(6, "0");
}

const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
function base32Decode(s: string): Uint8Array {
  let bits = 0;
  let val = 0;
  const out: number[] = [];
  for (const c of s.replace(/=+$/, "")) {
    const i = B32.indexOf(c);
    if (i < 0) throw new ToolError("Invalid Base32 secret.");
    val = (val << 5) | i;
    bits += 5;
    if (bits >= 8) {
      out.push((val >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return Uint8Array.from(out);
}

export function redactText(input: string): string {
  return input
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, "[email]")
    .replace(/\b(?:\d[ -]?){10,16}\b/g, "[phone]")
    .replace(/\b(?:\d[ -]*){13,19}\b/g, "[number]")
    .replace(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g, "[ip]");
}

export async function exportRsaKey(bits: number): Promise<string> {
  const pair = await crypto.subtle.generateKey(
    { name: "RSA-OAEP", modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["encrypt", "decrypt"],
  );
  const pub = await crypto.subtle.exportKey("spki", pair.publicKey);
  const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return `PUBLIC (SPKI base64):\n${b64(new Uint8Array(pub))}\n\nPRIVATE (PKCS8 base64):\n${b64(new Uint8Array(priv))}`;
}

export async function exportEd25519(): Promise<string> {
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("raw", pair.publicKey);
  const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return `Ed25519 public (raw base64):\n${b64(new Uint8Array(pub))}\n\nPrivate PKCS8:\n${b64(new Uint8Array(priv))}`;
}