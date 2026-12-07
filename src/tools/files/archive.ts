import { unzipSync, zipSync, type Unzipped } from "fflate";
import { ToolError } from "../types";

export function createZip(files: { name: string; bytes: Uint8Array }[]): Uint8Array {
  if (!files.length) throw new ToolError("Add at least one file.");
  const data: Record<string, Uint8Array> = {};
  for (const f of files) data[f.name.replace(/\\/g, "/")] = f.bytes;
  return zipSync(data, { level: 6 });
}

export function listZip(bytes: Uint8Array): string[] {
  const out = unzipSync(bytes);
  return Object.keys(out).sort();
}

export function extractZip(bytes: Uint8Array): Unzipped {
  try {
    return unzipSync(bytes);
  } catch {
    throw new ToolError("This doesn’t look like a valid ZIP file.");
  }
}

export function hexDump(bytes: Uint8Array, width = 16): string {
  const lines: string[] = [];
  for (let i = 0; i < bytes.length; i += width) {
    const chunk = bytes.subarray(i, i + width);
    const hex = [...chunk].map((b) => b.toString(16).padStart(2, "0")).join(" ");
    const ascii = [...chunk].map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : ".")).join("");
    lines.push(`${i.toString(16).padStart(8, "0")}  ${hex.padEnd(width * 3 - 1, " ")}  ${ascii}`);
  }
  return lines.join("\n");
}