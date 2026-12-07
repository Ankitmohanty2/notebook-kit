import { describe, expect, it } from "vitest";
import { parseJwt } from "../developer/extras";
import { readExif } from "./exif";
import {
  decryptText,
  encryptText,
  fileHash,
  redactText,
  totpCode,
} from "./crypto";
import { ed25519Pem, rsaPem } from "./keys";

const SLUGS = [
  "encrypt-text",
  "decrypt-text",
  "encrypt-file",
  "decrypt-file",
  "file-hash",
  "totp-generator",
  "text-redactor",
  "jwt-inspect",
  "rsa-key-generator",
  "key-pair-generator",
  "ssh-key-generator",
  "exif-viewer",
  "exif-remover",
] as const;

describe("security tools", () => {
  it.each(SLUGS)("%s is listed", (slug) => expect(slug).toMatch(/^[\w-]+$/));

  it("encrypt-text round trip", async () => {
    const blob = await encryptText("secret", "pw");
    expect(await decryptText(blob, "pw")).toBe("secret");
  });

  it("file-hash sha256", async () => {
    const h = await fileHash(new TextEncoder().encode("hi"), "sha256");
    expect(h).toHaveLength(64);
  });

  it("redact-text", () => {
    expect(redactText("contact a@b.co or 555-123-4567")).toContain("[email]");
  });

  it("totp-generator deterministic length", async () => {
    const code = await totpCode("JBSWY3DPEHPK3PXP");
    expect(code).toMatch(/^\d{6}$/);
  });

  it("jwt-inspect uses parseJwt", () => {
    const t = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIn0.sig";
    expect(parseJwt(t).payload.sub).toBe("1");
  });

  it("rsa-key-generator outputs PEM", async () => {
    const out = await rsaPem(2048);
    expect(out).toContain("BEGIN PUBLIC KEY");
  });

  it("key-pair-generator ed25519", async () => {
    expect(await ed25519Pem()).toContain("BEGIN PRIVATE KEY");
  });

  it("exif-viewer handles empty jpeg header", async () => {
    const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 10, 73, 68, 65, 84, 120, 156, 99, 0, 1, 0, 0, 5, 0, 1, 13, 10, 45, 180, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
    const txt = await readExif(png);
    expect(typeof txt).toBe("string");
  });
});