import { detectFromBytes, looksLikeText, SNIFF_BYTES } from "@/lib/files/detect";
import { formatBytes } from "@/lib/utils";
import { ToolError } from "../types";

export const MAX_TEXT_BYTES = 25 * 1024 * 1024;

/**
 * Reads a file as UTF-8 text after checking its size and that its bytes look like text.
 * Binary files (images, archives, PDFs…) are rejected even if their extension says ".txt".
 */
export async function readTextFile(file: File, maxBytes = MAX_TEXT_BYTES): Promise<string> {
  if (file.size > maxBytes) {
    throw new ToolError(`${file.name} is ${formatBytes(file.size)}; text tools accept up to ${formatBytes(maxBytes)}.`);
  }
  const buffer = await file.arrayBuffer();
  const sample = new Uint8Array(buffer, 0, Math.min(SNIFF_BYTES, buffer.byteLength));
  if (!looksLikeText(sample)) {
    const detected = detectFromBytes(sample, file.name);
    throw new ToolError(
      `${file.name} looks like ${detected.kind === "unknown" ? "a binary file" : `a ${detected.label}`}, not text.`,
    );
  }
  return new TextDecoder("utf-8").decode(buffer).replace(/^\uFEFF/, "");
}
