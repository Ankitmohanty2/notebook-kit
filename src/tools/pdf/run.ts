"use client";

import { ToolError } from "../types";
import type { PdfResult } from "./common";
import type { WorkerMessage, WorkerRequest } from "./pdf.worker";

export interface JobHandlers {
  onProgress?: (done: number, total: number, label?: string) => void;
  signal?: AbortSignal;
}

function spawn(): Worker {
  return new Worker(new URL("./pdf.worker.ts", import.meta.url), { type: "module" });
}

function call<T>(request: WorkerRequest, transfer: Transferable[], pick: (m: WorkerMessage) => T | undefined, h: JobHandlers = {}): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const worker = spawn();
    const finish = () => {
      worker.terminate();
      h.signal?.removeEventListener("abort", abort);
    };
    const abort = () => {
      finish();
      reject(new DOMException("Cancelled", "AbortError"));
    };
    if (h.signal?.aborted) return abort();
    h.signal?.addEventListener("abort", abort);
    worker.onmessage = (e: MessageEvent<WorkerMessage>) => {
      const m = e.data;
      if (m.type === "progress") return h.onProgress?.(m.done, m.total, m.label);
      if (m.type === "error") {
        finish();
        return reject(m.userError ? new ToolError(m.message) : new Error(m.message));
      }
      const v = pick(m);
      if (v !== undefined) {
        finish();
        resolve(v);
      }
    };
    worker.onerror = (e) => {
      finish();
      reject(new Error(e.message || "The PDF engine failed to start."));
    };
    worker.postMessage(request, transfer);
  });
}

/** Runs a PDF operation in a dedicated worker. Aborting terminates the worker immediately. */
export async function runPdfJob(
  op: string,
  files: File[],
  options: Record<string, string | number | boolean>,
  handlers: JobHandlers = {},
): Promise<PdfResult> {
  const inputs = await Promise.all(files.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()) })));
  return call(
    { kind: "run", op, inputs, options },
    inputs.map((i) => i.bytes.buffer),
    (m) => (m.type === "done" ? m.result : undefined),
    handlers,
  );
}

export async function describePdfFile(file: File): Promise<{ pages: number; encrypted: boolean } | { error: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return call({ kind: "describe", bytes }, [bytes.buffer], (m) => (m.type === "described" ? m.info : undefined));
}
