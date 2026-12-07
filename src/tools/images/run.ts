"use client";

import type { ProcessResult } from "./process";

export function runImage(bytes: Uint8Array, name: string, op: string, options: Record<string, string | number | boolean>): Promise<ProcessResult> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./image.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (e: MessageEvent<{ type: string; result?: ProcessResult; message?: string }>) => {
      worker.terminate();
      if (e.data.type === "done" && e.data.result) resolve(e.data.result);
      else reject(new Error(e.data.message ?? "Image processing failed."));
    };
    worker.onerror = () => {
      worker.terminate();
      reject(new Error("Image worker failed to start."));
    };
    worker.postMessage({ bytes, name, op, options }, [bytes.buffer]);
  });
}