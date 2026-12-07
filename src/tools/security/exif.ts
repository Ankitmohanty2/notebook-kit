import exifr from "exifr";
import { ToolError } from "../types";
import { canvasToBytes } from "../images/process";

export async function readExif(bytes: Uint8Array): Promise<string> {
  try {
    const data = await exifr.parse(bytes, { reviveValues: true, translateKeys: true, translateValues: true });
    if (!data || Object.keys(data).length === 0) return "No EXIF or metadata found in this file.";
    return JSON.stringify(data, (_, v) => (typeof v === "bigint" ? v.toString() : v instanceof Date ? v.toISOString() : v), 2);
  } catch {
    throw new ToolError("Could not read metadata from this image.");
  }
}

/** Re-encode through canvas to drop EXIF (JPEG/PNG/WebP). */
export async function stripExif(bytes: Uint8Array, name: string): Promise<{ bytes: Uint8Array; mime: string; name: string }> {
  const bitmap = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>]));
  try {
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    const lower = name.toLowerCase();
    const mime = lower.endsWith(".png") ? "image/png" : lower.endsWith(".webp") ? "image/webp" : "image/jpeg";
    const quality = mime === "image/png" ? 0.92 : 0.92;
    const out = await canvasToBytes(canvas, mime, quality);
    const ext = mime === "image/png" ? "png" : mime === "image/webp" ? "webp" : "jpg";
    const dot = name.lastIndexOf(".");
    const base = dot > 0 ? name.slice(0, dot) : name;
    return { bytes: out, mime, name: `${base}-clean.${ext}` };
  } finally {
    bitmap.close();
  }
}