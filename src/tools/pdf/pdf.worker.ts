/// <reference lib="webworker" />
import { ToolError } from "../types";
import type { EncodedImage, ImageCodec, PdfInput, PdfResult } from "./common";
import { jpegOrientation } from "./create";
import { describePdf, getOp } from "./ops";

export type WorkerRequest =
  | { kind: "run"; op: string; inputs: PdfInput[]; options: Record<string, string | number | boolean> }
  | { kind: "describe"; bytes: Uint8Array };

export type WorkerMessage =
  | { type: "progress"; done: number; total: number; label?: string }
  | { type: "done"; result: PdfResult }
  | { type: "described"; info: Awaited<ReturnType<typeof describePdf>> }
  | { type: "error"; message: string; userError: boolean };

const post = (m: WorkerMessage, transfer: Transferable[] = []) => (self as DedicatedWorkerGlobalScope).postMessage(m, transfer);

function fit(w: number, h: number, maxSide: number) {
  const s = Math.min(1, maxSide / Math.max(w, h));
  return { width: Math.max(1, Math.round(w * s)), height: Math.max(1, Math.round(h * s)) };
}

async function toJpeg(canvas: OffscreenCanvas, quality: number): Promise<Uint8Array> {
  const blob = await canvas.convertToBlob({ type: "image/jpeg", quality });
  return new Uint8Array(await blob.arrayBuffer());
}

function context(canvas: OffscreenCanvas) {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not available");
  return ctx;
}

const codec: ImageCodec = {
  async recompressJpeg(bytes, maxSide, quality): Promise<EncodedImage | null> {
    // Browsers apply EXIF rotation when decoding, but PDF viewers ignore it; skip such images.
    if (jpegOrientation(bytes) !== 1) return null;
    const bitmap = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "image/jpeg" }));
    const { width, height } = fit(bitmap.width, bitmap.height, maxSide);
    const canvas = new OffscreenCanvas(width, height);
    const ctx = context(canvas);
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(bitmap, 0, 0, width, height);
    bitmap.close();
    return { bytes: await toJpeg(canvas, quality), width, height, gray: false };
  },
  async encodeRaw(pixels, w, h, channels, maxSide, quality): Promise<EncodedImage | null> {
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let i = 0; i < w * h; i++) {
      const r = pixels[i * channels];
      rgba[i * 4] = r;
      rgba[i * 4 + 1] = channels === 3 ? pixels[i * 3 + 1] : r;
      rgba[i * 4 + 2] = channels === 3 ? pixels[i * 3 + 2] : r;
      rgba[i * 4 + 3] = 255;
    }
    const full = new OffscreenCanvas(w, h);
    context(full).putImageData(new ImageData(rgba, w, h), 0, 0);
    const { width, height } = fit(w, h, maxSide);
    let canvas = full;
    if (width !== w || height !== h) {
      canvas = new OffscreenCanvas(width, height);
      const ctx = context(canvas);
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(full, 0, 0, width, height);
    }
    return { bytes: await toJpeg(canvas, quality), width, height, gray: false };
  },
  async toEmbeddable(bytes, mime) {
    const bitmap = await createImageBitmap(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: mime }));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    context(canvas).drawImage(bitmap, 0, 0);
    bitmap.close();
    const jpg = mime === "image/jpeg";
    const blob = await canvas.convertToBlob(jpg ? { type: "image/jpeg", quality: 0.92 } : { type: "image/png" });
    return { bytes: new Uint8Array(await blob.arrayBuffer()), format: jpg ? "jpg" : "png" };
  },
};

self.onmessage = async (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  try {
    if (req.kind === "describe") {
      post({ type: "described", info: await describePdf(req.bytes) });
      return;
    }
    const op = await getOp(req.op);
    const result = await op(req.inputs, req.options, {
      codec,
      progress: (done, total, label) => post({ type: "progress", done, total, label }),
    });
    const buffers = new Set<ArrayBuffer>();
    for (const f of result.files) if (f.bytes.buffer instanceof ArrayBuffer) buffers.add(f.bytes.buffer);
    post({ type: "done", result }, [...buffers]);
  } catch (err) {
    const userError = err instanceof ToolError;
    post({ type: "error", message: err instanceof Error ? err.message : String(err), userError });
  }
};
