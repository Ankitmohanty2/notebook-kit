import { marked } from "marked";
import { ToolError } from "../types";
import { textToPdf } from "./create";
import type { OpContext, PdfInput, PdfOp, PdfResult } from "./common";

export const pdfToText: PdfOp<Record<string, never>> = async (inputs, _o, ctx) => {
  const input = inputs[0];
  const text = await extractPdfText(input.bytes, ctx);
  return { files: [{ name: `${input.name.replace(/\.pdf$/i, "")}.txt`, bytes: new TextEncoder().encode(text), mime: "text/plain" }] };
};

export const pdfWordCounter: PdfOp<Record<string, never>> = async (inputs, _o, ctx) => {
  const text = await extractPdfText(inputs[0].bytes, ctx);
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return {
    files: [],
    report: [{ title: "Word count", rows: [["Words", String(words)], ["Characters", String(text.length)]] }],
  };
};

export const markdownToPdf: PdfOp<{ paper: string; font: string; size: number; marginMm: number; text: string }> = async (inputs, o, ctx) => {
  const raw = inputs[0] ? new TextDecoder().decode(inputs[0].bytes) : o.text;
  const html = await marked.parse(raw);
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return textToPdf([{ name: "doc.md", bytes: new TextEncoder().encode(text) }], { ...o, paper: o.paper ?? "a4", font: "helvetica", size: 11, marginMm: 20, text: "" }, ctx);
};

export const htmlToPdf: PdfOp<{ paper: string; font: string; size: number; marginMm: number; text: string }> = async (inputs, o, ctx) => {
  const html = inputs[0] ? new TextDecoder().decode(inputs[0].bytes) : o.text;
  const text = html.replace(/<style[^>]*>[\s\S]*?<\/style>/gi, "").replace(/<[^>]+>/g, "\n").replace(/\n{2,}/g, "\n").trim();
  return textToPdf([{ name: "doc.html", bytes: new TextEncoder().encode(text) }], { ...o, paper: o.paper ?? "a4", font: "helvetica", size: 11, marginMm: 20, text: "" }, ctx);
};

export const pdfUnsupported: PdfOp<Record<string, never>> = async () => {
  throw new ToolError("pdf-lib cannot encrypt or decrypt PDFs in the browser. Use a desktop tool for password protection.");
};

async function extractPdfText(bytes: Uint8Array, ctx: OpContext): Promise<string> {
  ctx.progress(0, 1, "Loading PDF.js");
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/legacy/build/pdf.worker.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: bytes }).promise;
  const parts: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    ctx.progress(i, doc.numPages, `Page ${i}`);
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    parts.push(content.items.map((it) => ("str" in it ? it.str : "") ?? "").join(" "));
  }
  return parts.join("\n\n");
}