import { detectFromBytes } from "@/lib/files/detect";
import { formatBytes } from "@/lib/utils";
import { fileHash } from "../security/crypto";

export async function fileInspector(bytes: Uint8Array, name: string) {
  const sig = detectFromBytes(bytes.subarray(0, Math.min(bytes.length, 64)), name);
  const sha = await fileHash(bytes, "sha256");
  return {
    metrics: [
      { label: "Size", value: formatBytes(bytes.length) },
      { label: "SHA-256", value: sha.slice(0, 16) + "…" },
    ],
    rows: [
      { label: "Name", value: name, mono: true },
      { label: "Detected", value: `${sig.kind} (${sig.mime})`, mono: true },
      { label: "Label", value: sig.label },
      { label: "SHA-256", value: sha, mono: true },
    ],
    summary: "Inspected locally.",
  };
}

export function fileTypeDetect(bytes: Uint8Array, name: string) {
  const sig = detectFromBytes(bytes.subarray(0, Math.min(bytes.length, 64)), name);
  return `${sig.kind}\n${sig.mime}\n${sig.label}`;
}

export async function compareFiles(a: Uint8Array, b: Uint8Array) {
  const [ha, hb] = await Promise.all([fileHash(a, "sha256"), fileHash(b, "sha256")]);
  return ha === hb ? "Files are identical (SHA-256 match)." : `Different.\nA: ${ha}\nB: ${hb}`;
}

export function batchRenamePlan(names: string[], pattern: string): string {
  const lines = names.map((n, i) => {
    const dot = n.lastIndexOf(".");
    const base = dot > 0 ? n.slice(0, dot) : n;
    const ext = dot > 0 ? n.slice(dot) : "";
  const out = pattern
      .replace(/\{name\}/g, base)
      .replace(/\{ext\}/g, ext.replace(/^\./, ""))
      .replace(/\{n\}/g, String(i + 1))
      .replace(/\{nn\}/g, String(i + 1).padStart(2, "0"));
    return `${n} → ${out}${out.includes(".") ? "" : ext}`;
  });
  return lines.join("\n");
}

export function duplicateNames(files: string[]): string {
  const seen = new Map<string, number>();
  const dupes: string[] = [];
  for (const f of files) {
    const k = f.toLowerCase();
    const c = (seen.get(k) ?? 0) + 1;
    seen.set(k, c);
    if (c === 2) dupes.push(f);
  }
  return dupes.length ? dupes.join("\n") : "No duplicate file names in the list.";
}

export function folderSummary(files: { name: string; size: number }[]): string {
  const total = files.reduce((s, f) => s + f.size, 0);
  const byExt = new Map<string, number>();
  for (const f of files) {
    const ext = f.name.includes(".") ? f.name.split(".").pop()!.toLowerCase() : "(none)";
    byExt.set(ext, (byExt.get(ext) ?? 0) + 1);
  }
  const extLines = [...byExt.entries()].sort((a, b) => b[1] - a[1]).map(([e, c]) => `${e}: ${c}`);
  return `Files: ${files.length}\nTotal size: ${formatBytes(total)}\n\nBy extension:\n${extLines.join("\n")}`;
}

export function sizeBreakdown(files: { name: string; size: number }[]): string {
  const sorted = [...files].sort((a, b) => b.size - a.size);
  return sorted.map((f) => `${formatBytes(f.size).padStart(10)}  ${f.name}`).join("\n");
}