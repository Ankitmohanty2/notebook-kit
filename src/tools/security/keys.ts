import { ToolError } from "../types";

function b64(bytes: ArrayBuffer | Uint8Array) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)));
}

function pem(label: string, der: ArrayBuffer) {
  const body = b64(der).match(/.{1,64}/g)?.join("\n") ?? "";
  return `-----BEGIN ${label}-----\n${body}\n-----END ${label}-----`;
}

export async function rsaPem(bits: number): Promise<string> {
  if (bits < 2048 || bits > 4096 || bits % 1024 !== 0) throw new ToolError("Use 2048, 3072 or 4096 bits.");
  const pair = await crypto.subtle.generateKey(
    { name: "RSA-OAEP", modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["encrypt", "decrypt"],
  );
  const pub = await crypto.subtle.exportKey("spki", pair.publicKey);
  const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return `${pem("PUBLIC KEY", pub)}\n\n${pem("PRIVATE KEY", priv)}`;
}

export async function ed25519Pem(): Promise<string> {
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("spki", pair.publicKey);
  const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return `${pem("PUBLIC KEY", pub)}\n\n${pem("PRIVATE KEY", priv)}`;
}

export async function ecdsaP256Pem(): Promise<string> {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("spki", pair.publicKey);
  const priv = await crypto.subtle.exportKey("pkcs8", pair.privateKey);
  return `${pem("PUBLIC KEY", pub)}\n\n${pem("PRIVATE KEY", priv)}`;
}

export async function keyPairBundle(kind: string, bits: number): Promise<string> {
  if (kind === "ed25519") return ed25519Pem();
  if (kind === "ecdsa") return ecdsaP256Pem();
  if (kind === "rsa") return rsaPem(bits);
  throw new ToolError("Choose Ed25519, RSA or ECDSA P-256.");
}

/** OpenSSH-style single-line public key comment for Ed25519 (PEM private saved separately). */
export async function sshEd25519(comment: string): Promise<string> {
  const pair = await crypto.subtle.generateKey({ name: "Ed25519" }, true, ["sign", "verify"]);
  const pubRaw = new Uint8Array(await crypto.subtle.exportKey("raw", pair.publicKey));
  const privPkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  const sshPub = opensshPublic("ssh-ed25519", pubRaw, comment || "notebook-kit");
  const privateBlock = pem("OPENSSH PRIVATE KEY", await wrapOpensshPrivate(privPkcs8, "ssh-ed25519", pubRaw));
  return `${sshPub}\n\n${privateBlock}`;
}

export async function sshRsa(bits: number, comment: string): Promise<string> {
  const pair = await crypto.subtle.generateKey(
    { name: "RSASSA-PKCS1-v1_5", modulusLength: bits, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" },
    true,
    ["sign", "verify"],
  );
  const pubSpki = new Uint8Array(await crypto.subtle.exportKey("spki", pair.publicKey));
  const privPkcs8 = new Uint8Array(await crypto.subtle.exportKey("pkcs8", pair.privateKey));
  const pubDer = spkiToRsaPub(pubSpki);
  const sshPub = opensshPublic("ssh-rsa", pubDer, comment || "notebook-kit");
  return `${sshPub}\n\n${pem("PRIVATE KEY", privPkcs8.buffer)}`;
}

function opensshPublic(alg: string, blob: Uint8Array, comment: string) {
  const parts = [alg, blob];
  const packed = sshPack(parts);
  return `${alg} ${btoa(String.fromCharCode(...packed))} ${comment}`;
}

function sshPack(parts: (string | Uint8Array)[]) {
  let len = 0;
  for (const p of parts) len += 4 + (typeof p === "string" ? new TextEncoder().encode(p).length : p.length);
  const out = new Uint8Array(len);
  const view = new DataView(out.buffer);
  let o = 0;
  for (const p of parts) {
    const bytes = typeof p === "string" ? new TextEncoder().encode(p) : p;
    view.setUint32(o, bytes.length, false);
    o += 4;
    out.set(bytes, o);
    o += bytes.length;
  }
  return out;
}

/** Minimal OpenSSH private key block (unencrypted) for Ed25519 PKCS8. */
async function wrapOpensshPrivate(pkcs8: Uint8Array, alg: string, pubRaw: Uint8Array): Promise<ArrayBuffer> {
  const check = crypto.getRandomValues(new Uint8Array(4));
  const inner = sshPack([
    check,
    check,
    alg,
    pubRaw,
    pkcs8,
    new TextEncoder().encode(""),
  ]);
  const header = new TextEncoder().encode("openssh-keyfile\u0000\u0000\u0000\u0000none\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000\u0000");
  const out = new Uint8Array(header.length + 4 + inner.length);
  out.set(header, 0);
  new DataView(out.buffer).setUint32(header.length, inner.length, false);
  out.set(inner, header.length + 4);
  return out.buffer;
}

function spkiToRsaPub(spki: Uint8Array): Uint8Array {
  // SPKI ends with BIT STRING containing PKCS#1 RSAPublicKey (modulus + exponent).
  let i = spki.length - 1;
  while (i > 0 && spki[i] === 0) i--;
  const bitString = spki.slice(spki.indexOf(0x03) + 2, i + 1);
  const pkcs1 = bitString[0] === 0 ? bitString.slice(1) : bitString;
  return pkcs1;
}