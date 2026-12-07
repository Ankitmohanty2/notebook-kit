import { PDFDocument } from "pdf-lib";
import type { OptionValues } from "../types";
import { isPdf, type PdfOp } from "./common";

/** Every operation the PDF worker can run, loaded on first use. */
const OPS: Record<string, () => Promise<PdfOp<OptionValues>>> = {
  merge: () => import("./pages").then((m) => m.merge),
  split: () => import("./pages").then((m) => m.split as PdfOp<OptionValues>),
  extract: () => import("./pages").then((m) => m.extract as PdfOp<OptionValues>),
  deletePages: () => import("./pages").then((m) => m.deletePages as PdfOp<OptionValues>),
  oddEven: () => import("./pages").then((m) => m.oddEven as PdfOp<OptionValues>),
  reverse: () => import("./pages").then((m) => m.reverse),
  rotate: () => import("./pages").then((m) => m.rotate as PdfOp<OptionValues>),
  duplicate: () => import("./pages").then((m) => m.duplicate as PdfOp<OptionValues>),
  reorder: () => import("./pages").then((m) => m.reorder as PdfOp<OptionValues>),
  interleave: () => import("./pages").then((m) => m.interleave as PdfOp<OptionValues>),
  pageNumbers: () => import("./stamp").then((m) => m.pageNumbers as PdfOp<OptionValues>),
  addDate: () => import("./stamp").then((m) => m.addDate as PdfOp<OptionValues>),
  headerFooter: () => import("./stamp").then((m) => m.headerFooter as PdfOp<OptionValues>),
  bates: () => import("./stamp").then((m) => m.bates as PdfOp<OptionValues>),
  watermark: () => import("./stamp").then((m) => m.watermark as PdfOp<OptionValues>),
  margins: () => import("./stamp").then((m) => m.margins as PdfOp<OptionValues>),
  resize: () => import("./stamp").then((m) => m.resize as PdfOp<OptionValues>),
  nUp: () => import("./stamp").then((m) => m.nUp as PdfOp<OptionValues>),
  booklet: () => import("./stamp").then((m) => m.booklet as PdfOp<OptionValues>),
  compress: () => import("./compress").then((m) => m.compress as PdfOp<OptionValues>),
  metadata: () => import("./inspect").then((m) => m.metadata as PdfOp<OptionValues>),
  removeMetadata: () => import("./inspect").then((m) => m.removeMetadata),
  pageDimensions: () => import("./inspect").then((m) => m.pageDimensions),
  pageCounter: () => import("./inspect").then((m) => m.pageCounter),
  version: () => import("./inspect").then((m) => m.version),
  fonts: () => import("./inspect").then((m) => m.fonts),
  colorSpaces: () => import("./inspect").then((m) => m.colorSpaces),
  structure: () => import("./inspect").then((m) => m.structure),
  sizeAnalyzer: () => import("./inspect").then((m) => m.sizeAnalyzer),
  attachments: () => import("./inspect").then((m) => m.attachments),
  extractImages: () => import("./inspect").then((m) => m.extractImages as PdfOp<OptionValues>),
  flatten: () => import("./inspect").then((m) => m.flatten),
  imagesToPdf: () => import("./create").then((m) => m.imagesToPdf as PdfOp<OptionValues>),
  textToPdf: () => import("./create").then((m) => m.textToPdf as PdfOp<OptionValues>),
  pdfToText: () => import("./render").then((m) => m.pdfToText as PdfOp<OptionValues>),
  pdfWordCounter: () => import("./render").then((m) => m.pdfWordCounter as PdfOp<OptionValues>),
  markdownToPdf: () => import("./render").then((m) => m.markdownToPdf as PdfOp<OptionValues>),
  htmlToPdf: () => import("./render").then((m) => m.htmlToPdf as PdfOp<OptionValues>),
  pdfProtect: () => import("./render").then((m) => m.pdfUnsupported as PdfOp<OptionValues>),
  pdfUnlock: () => import("./render").then((m) => m.pdfUnsupported as PdfOp<OptionValues>),
  pdfRestrict: () => import("./render").then((m) => m.pdfUnsupported as PdfOp<OptionValues>),
  pdfChangePassword: () => import("./render").then((m) => m.pdfUnsupported as PdfOp<OptionValues>),
};

export type PdfOpName = keyof typeof OPS;
export const PDF_OP_NAMES = Object.keys(OPS) as PdfOpName[];

export async function getOp(name: string): Promise<PdfOp<OptionValues>> {
  const load = OPS[name];
  if (!load) throw new Error(`Unknown PDF operation ${name}`);
  return load();
}

/** Page count and encryption of a file, for the file list. */
export async function describePdf(bytes: Uint8Array): Promise<{ pages: number; encrypted: boolean } | { error: string }> {
  if (!isPdf(bytes)) return { error: "Not a PDF" };
  try {
    const doc = await PDFDocument.load(bytes, { ignoreEncryption: true, updateMetadata: false });
    const pages = doc.getPageCount();
    if (!pages) return { error: "Damaged or unreadable PDF" };
    return { pages, encrypted: doc.isEncrypted };
  } catch {
    return { error: "Damaged or unreadable PDF" };
  }
}
