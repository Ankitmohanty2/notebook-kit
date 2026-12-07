import type { InputKind } from "@/lib/registry/types";

export interface Detection {
  kind: InputKind | "unknown";
  /** Human label such as "PNG image". */
  label: string;
  /** MIME type implied by the content (not the browser-reported one). */
  mime: string;
  /** "signature" = matched magic bytes; "content" = text sniffing; "extension" = name only. */
  basis: "signature" | "content" | "extension" | "none";
  /** True when the file name's extension disagrees with the detected content. */
  extensionMismatch: boolean;
}

interface Signature {
  test: (b: Uint8Array) => boolean;
  kind: InputKind;
  label: string;
  mime: string;
  exts: string[];
}

const startsWith = (b: Uint8Array, bytes: number[], offset = 0) =>
  b.length >= offset + bytes.length && bytes.every((v, i) => b[offset + i] === v);

const ascii = (b: Uint8Array, start: number, len: number) =>
  String.fromCharCode(...b.subarray(start, Math.min(b.length, start + len)));

const ftyp = (b: Uint8Array) => (ascii(b, 4, 4) === "ftyp" ? ascii(b, 8, 4) : null);

/** Ordered list of binary signatures. More specific checks come first. */
const SIGNATURES: Signature[] = [
  { test: (b) => startsWith(b, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), kind: "image", label: "PNG image", mime: "image/png", exts: ["png"] },
  { test: (b) => startsWith(b, [0xff, 0xd8, 0xff]), kind: "image", label: "JPEG image", mime: "image/jpeg", exts: ["jpg", "jpeg", "jfif"] },
  { test: (b) => ascii(b, 0, 6) === "GIF87a" || ascii(b, 0, 6) === "GIF89a", kind: "image", label: "GIF image", mime: "image/gif", exts: ["gif"] },
  { test: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WEBP", kind: "image", label: "WebP image", mime: "image/webp", exts: ["webp"] },
  { test: (b) => ["avif", "avis"].includes(ftyp(b) ?? ""), kind: "image", label: "AVIF image", mime: "image/avif", exts: ["avif"] },
  { test: (b) => ["heic", "heix", "mif1", "msf1"].includes(ftyp(b) ?? ""), kind: "image", label: "HEIC image", mime: "image/heic", exts: ["heic", "heif"] },
  { test: (b) => startsWith(b, [0x42, 0x4d]) && b.length > 14, kind: "image", label: "BMP image", mime: "image/bmp", exts: ["bmp"] },
  { test: (b) => startsWith(b, [0x00, 0x00, 0x01, 0x00]), kind: "image", label: "ICO icon", mime: "image/x-icon", exts: ["ico"] },
  { test: (b) => startsWith(b, [0x49, 0x49, 0x2a, 0x00]) || startsWith(b, [0x4d, 0x4d, 0x00, 0x2a]), kind: "image", label: "TIFF image", mime: "image/tiff", exts: ["tif", "tiff"] },
  { test: (b) => ascii(b, 0, 5) === "%PDF-", kind: "pdf", label: "PDF document", mime: "application/pdf", exts: ["pdf"] },
  { test: (b) => startsWith(b, [0x50, 0x4b, 0x03, 0x04]) || startsWith(b, [0x50, 0x4b, 0x05, 0x06]), kind: "zip", label: "ZIP archive", mime: "application/zip", exts: ["zip", "docx", "xlsx", "pptx", "epub", "jar", "apk", "odt"] },
  { test: (b) => ascii(b, 0, 4) === "RIFF" && ascii(b, 8, 4) === "WAVE", kind: "audio", label: "WAV audio", mime: "audio/wav", exts: ["wav"] },
  { test: (b) => ascii(b, 0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0 && (b[1] & 0x06) !== 0), kind: "audio", label: "MP3 audio", mime: "audio/mpeg", exts: ["mp3"] },
  { test: (b) => ascii(b, 0, 4) === "OggS", kind: "audio", label: "Ogg media", mime: "audio/ogg", exts: ["ogg", "oga", "opus", "ogv"] },
  { test: (b) => ascii(b, 0, 4) === "fLaC", kind: "audio", label: "FLAC audio", mime: "audio/flac", exts: ["flac"] },
  { test: (b) => ["M4A ", "M4B "].includes(ftyp(b) ?? ""), kind: "audio", label: "M4A audio", mime: "audio/mp4", exts: ["m4a", "m4b"] },
  { test: (b) => ftyp(b) === "qt  ", kind: "video", label: "QuickTime video", mime: "video/quicktime", exts: ["mov"] },
  { test: (b) => ftyp(b) !== null, kind: "video", label: "MP4 video", mime: "video/mp4", exts: ["mp4", "m4v", "3gp"] },
  { test: (b) => startsWith(b, [0x1a, 0x45, 0xdf, 0xa3]), kind: "video", label: "WebM / Matroska video", mime: "video/webm", exts: ["webm", "mkv"] },
  { test: (b) => startsWith(b, [0x00, 0x01, 0x00, 0x00, 0x00]), kind: "font", label: "TrueType font", mime: "font/ttf", exts: ["ttf"] },
  { test: (b) => ascii(b, 0, 4) === "OTTO", kind: "font", label: "OpenType font", mime: "font/otf", exts: ["otf"] },
  { test: (b) => ascii(b, 0, 4) === "wOFF", kind: "font", label: "WOFF font", mime: "font/woff", exts: ["woff"] },
  { test: (b) => ascii(b, 0, 4) === "wOF2", kind: "font", label: "WOFF2 font", mime: "font/woff2", exts: ["woff2"] },
];

const TEXT_BY_EXT: Record<string, { kind: InputKind; label: string; mime: string }> = {
  csv: { kind: "csv", label: "CSV table", mime: "text/csv" },
  tsv: { kind: "csv", label: "TSV table", mime: "text/tab-separated-values" },
  json: { kind: "json", label: "JSON", mime: "application/json" },
  geojson: { kind: "json", label: "GeoJSON", mime: "application/geo+json" },
  yaml: { kind: "yaml", label: "YAML", mime: "application/yaml" },
  yml: { kind: "yaml", label: "YAML", mime: "application/yaml" },
  xml: { kind: "xml", label: "XML", mime: "application/xml" },
  svg: { kind: "svg", label: "SVG image", mime: "image/svg+xml" },
  html: { kind: "html", label: "HTML", mime: "text/html" },
  htm: { kind: "html", label: "HTML", mime: "text/html" },
  md: { kind: "markdown", label: "Markdown", mime: "text/markdown" },
  markdown: { kind: "markdown", label: "Markdown", mime: "text/markdown" },
  sql: { kind: "sql", label: "SQL", mime: "application/sql" },
  txt: { kind: "text", label: "Plain text", mime: "text/plain" },
};

export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? name.slice(dot + 1).toLowerCase() : "";
}

/** True when the sample decodes as UTF-8 and contains no NUL or many control bytes. */
export function looksLikeText(sample: Uint8Array): boolean {
  if (sample.length === 0) return true;
  let control = 0;
  for (const byte of sample) {
    if (byte === 0) return false;
    if (byte < 9 || (byte > 13 && byte < 32)) control++;
  }
  if (control / sample.length > 0.05) return false;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(sample.subarray(0, Math.max(0, sample.length - 4)));
    return true;
  } catch {
    return false;
  }
}

function sniffText(text: string, ext: string): { kind: InputKind; label: string; mime: string; basis: Detection["basis"] } {
  const head = text.replace(/^\uFEFF/, "").trimStart().slice(0, 2048);
  const lower = head.toLowerCase();
  if (/^<\?xml[\s\S]*?<svg[\s>]/i.test(head) || /^<svg[\s>]/i.test(head)) return { kind: "svg", label: "SVG image", mime: "image/svg+xml", basis: "content" };
  if (lower.startsWith("<!doctype html") || lower.startsWith("<html")) return { kind: "html", label: "HTML", mime: "text/html", basis: "content" };
  if (lower.startsWith("<?xml")) return { kind: "xml", label: "XML", mime: "application/xml", basis: "content" };
  if ((head.startsWith("{") || head.startsWith("[")) && (ext === "json" || ext === "geojson" || ext === "")) {
    return { kind: "json", label: "JSON", mime: "application/json", basis: "content" };
  }
  const byExt = TEXT_BY_EXT[ext];
  if (byExt) return { ...byExt, basis: "extension" };
  if (head.startsWith("{") || head.startsWith("[")) return { kind: "json", label: "JSON", mime: "application/json", basis: "content" };
  return { kind: "text", label: "Plain text", mime: "text/plain", basis: "content" };
}

/**
 * Identifies a file from its first bytes. Binary formats are decided by magic numbers;
 * text formats by content sniffing with the extension as a tie-breaker.
 * Pass at least the first 4 KB of the file.
 */
export function detectFromBytes(sample: Uint8Array, fileName: string): Detection {
  const ext = extensionOf(fileName);
  for (const sig of SIGNATURES) {
    if (sig.test(sample)) {
      return {
        kind: sig.kind,
        label: sig.label,
        mime: sig.mime,
        basis: "signature",
        extensionMismatch: ext !== "" && !sig.exts.includes(ext),
      };
    }
  }
  if (looksLikeText(sample)) {
    const text = new TextDecoder("utf-8").decode(sample);
    const r = sniffText(text, ext);
    const expected = TEXT_BY_EXT[ext]?.kind;
    return {
      kind: r.kind,
      label: r.label,
      mime: r.mime,
      basis: r.basis,
      extensionMismatch: !!expected && expected !== r.kind && !(expected === "xml" && r.kind === "svg"),
    };
  }
  return { kind: "unknown", label: "Unknown binary", mime: "application/octet-stream", basis: "none", extensionMismatch: false };
}

export const SNIFF_BYTES = 4096;

export async function detectFile(file: Blob & { name: string }): Promise<Detection> {
  const sample = new Uint8Array(await file.slice(0, SNIFF_BYTES).arrayBuffer());
  return detectFromBytes(sample, file.name);
}
