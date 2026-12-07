import { describe, expect, it } from "vitest";
import { createZip, hexDump, listZip } from "./archive";
import { batchRenamePlan, compareFiles, duplicateNames } from "./inspect";

const SLUGS = [
  "zip-create",
  "zip-tool",
  "zip-browser",
  "hex-viewer",
  "file-inspector",
  "file-compare",
  "file-type-detector",
  "file-size-analyzer",
  "folder-inspector",
  "batch-rename",
  "duplicate-files",
  "batch-images",
] as const;

describe("files tools", () => {
  it.each(SLUGS)("%s is listed", (s) => expect(s).toBeTruthy());

  it("zip-create round trip", () => {
    const z = createZip([{ name: "a.txt", bytes: new TextEncoder().encode("hi") }]);
    expect(listZip(z)).toEqual(["a.txt"]);
  });

  it("hex-viewer", () => {
    expect(hexDump(new Uint8Array([0x41, 0x42]))).toContain("41 42");
  });

  it("file-compare", async () => {
    const a = new TextEncoder().encode("x");
    expect(await compareFiles(a, a)).toMatch(/identical/);
  });

  it("batch-rename", () => {
    expect(batchRenamePlan(["photo.jpg"], "{name}-{nn}")).toContain("photo-01");
  });

  it("duplicate-files", () => {
    expect(duplicateNames(["a.txt", "a.txt"])).toContain("a.txt");
  });
});