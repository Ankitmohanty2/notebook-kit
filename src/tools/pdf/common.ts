import { EncryptedPDFError, PDFDocument, type PDFPage } from "pdf-lib";
import { baseName } from "@/lib/utils";
import { ToolError, type OptionValues } from "../types";

export interface PdfInput {
  name: string;
  bytes: Uint8Array;
}

export interface OutputFile {
  name: string;
  bytes: Uint8Array;
  mime: string;
  /** Page count, for PDFs. */
  pages?: number;
}

export interface ReportSection {
  title: string;
  rows?: [string, string][];
  table?: { columns: string[]; rows: string[][] };
}

export interface PdfResult {
  files: OutputFile[];
  report?: ReportSection[];
  /** Plain-language note shown with the result, e.g. why nothing got smaller. */
  notice?: string;
}

export type Progress = (done: number, total: number, label?: string) => void;

/** Re-encodes raster images; supplied by the worker (OffscreenCanvas) or by tests. */
export interface ImageCodec {
  /** Decodes JPEG bytes and re-encodes them as JPEG, scaled to fit `maxSide`. */
  recompressJpeg(bytes: Uint8Array, maxSide: number, quality: number): Promise<EncodedImage | null>;
  /** Encodes raw 8-bit pixels (1 = gray, 3 = RGB channels) as JPEG, scaled to fit `maxSide`. */
  encodeRaw(pixels: Uint8Array, width: number, height: number, channels: 1 | 3, maxSide: number, quality: number): Promise<EncodedImage | null>;
  /** Converts any browser-decodable image to PNG or JPEG, applying EXIF orientation. */
  toEmbeddable(bytes: Uint8Array, mime: string): Promise<{ bytes: Uint8Array; format: "png" | "jpg" }>;
}

export interface EncodedImage {
  bytes: Uint8Array;
  width: number;
  height: number;
  gray: boolean;
}

export interface OpContext {
  progress: Progress;
  codec?: ImageCodec;
}

export type PdfOp<O extends OptionValues = OptionValues> = (inputs: PdfInput[], options: O, ctx: OpContext) => Promise<PdfResult>;

export const PDF_MIME = "application/pdf";

export async function loadPdf(input: PdfInput): Promise<PDFDocument> {
  if (!isPdf(input.bytes)) throw new ToolError(`${input.name} isn’t a PDF (it doesn’t start with a PDF header).`);
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(input.bytes, { updateMetadata: false });
  } catch (e) {
    if (e instanceof EncryptedPDFError) {
      throw new ToolError(`${input.name} is password-protected or restricted. Remove the protection first, then try again.`);
    }
    throw damaged(input);
  }
  assertReadable(doc, input);
  return doc;
}

const damaged = (input: PdfInput) => new ToolError(`${input.name} couldn’t be read as a PDF. It may be damaged or incomplete.`);

/** pdf-lib accepts some broken files without complaint; make sure there is a page tree. */
export function assertReadable(doc: PDFDocument, input: PdfInput): void {
  let pages = 0;
  try {
    pages = doc.getPageCount();
  } catch {
    throw damaged(input);
  }
  if (pages === 0) throw damaged(input);
}

export function isPdf(bytes: Uint8Array): boolean {
  // The header may be preceded by junk bytes; readers accept it within the first 1 KB.
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return head.includes("%PDF-");
}

export async function savePdf(doc: PDFDocument, name: string): Promise<OutputFile> {
  const bytes = await doc.save({ useObjectStreams: true });
  return { name, bytes, mime: PDF_MIME, pages: doc.getPageCount() };
}

/** New empty document marked as produced by Notebook Kit. */
export async function createPdf(): Promise<PDFDocument> {
  const doc = await PDFDocument.create();
  doc.setProducer("Notebook Kit");
  doc.setCreator("Notebook Kit");
  return doc;
}

/** Copies pages (zero-based, any order, repeats allowed) from `src` into a new document. */
export async function copyToNew(src: PDFDocument, pages: number[]): Promise<PDFDocument> {
  const out = await createPdf();
  const copied = await out.copyPages(src, pages);
  for (const p of copied) out.addPage(p);
  const title = src.getTitle();
  if (title) out.setTitle(title);
  return out;
}

export const outName = (input: PdfInput, suffix: string, ext = "pdf") => `${baseName(input.name)}-${suffix}.${ext}`;

export function requireOne(inputs: PdfInput[]): PdfInput {
  if (!inputs[0]) throw new ToolError("Add a PDF first.");
  return inputs[0];
}

/** Normalised page rotation in degrees: 0, 90, 180 or 270. */
export function rotationOf(page: PDFPage): number {
  return (((page.getRotation().angle % 360) + 360) % 360) as number;
}

/** Size of the page as displayed (crop box, after rotation). */
export function visualSize(page: PDFPage): { width: number; height: number } {
  const { width, height } = page.getCropBox();
  return rotationOf(page) % 180 === 0 ? { width, height } : { width: height, height: width };
}

/**
 * Maps a point in the page's displayed frame (origin bottom-left, after rotation) into its
 * user space, and returns the text rotation that reads left-to-right on screen.
 */
export function toUserSpace(page: PDFPage, vx: number, vy: number): { x: number; y: number; rotate: number } {
  const box = page.getCropBox();
  const r = rotationOf(page);
  const { width: W, height: H } = box;
  let x: number;
  let y: number;
  if (r === 90) [x, y] = [W - vy, vx];
  else if (r === 180) [x, y] = [W - vx, H - vy];
  else if (r === 270) [x, y] = [vy, H - vx];
  else [x, y] = [vx, vy];
  return { x: x + box.x, y: y + box.y, rotate: r };
}
