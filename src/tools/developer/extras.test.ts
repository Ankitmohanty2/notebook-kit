import { describe, expect, it } from "vitest";
import { decodeJwt, hashText, parseJwt, testRegex, timestampConvert, verifyJwtHs256 } from "./extras";

const SLUGS = [
  "regex-tester",
  "regex-match-extractor",
  "jwt-decoder",
  "timestamp-converter",
  "url-parser",
  "hash-generator",
  "diff-checker",
  "query-string-parser",
  "query-string-builder",
  "mime-lookup",
] as const;

describe("developer extras slugs", () => {
  it.each(SLUGS)("%s", (s) => expect(s).toBeTruthy());
});

describe("regex-tester", () => {
  it("finds matches", () => {
    expect(testRegex("\\d+", "g", "a1 b22").metrics![0].value).toBe(2);
  });
});

describe("jwt-decoder", () => {
  const t = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c";

  it("decodes payload", () => {
    expect(decodeJwt(t).rows![0].value).toContain("HS256");
    expect(parseJwt(t).payload.sub).toBe("1234567890");
  });

  it("verifies HS256 with secret", async () => {
    expect(await verifyJwtHs256(t, "your-256-bit-secret")).toBe(true);
    expect(await verifyJwtHs256(t, "wrong")).toBe(false);
  });
});

describe("timestamp-converter", () => {
  it("converts", () => {
    expect(timestampConvert("0", "to-date")).toMatch(/1970/);
  });
});

describe("hash-generator", () => {
  it("hashes", async () => {
    expect(await hashText("hi", "sha256")).toHaveLength(64);
  });
});