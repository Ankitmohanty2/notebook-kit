import { degrees, rgb, StandardFonts, type PDFDocument, type PDFEmbeddedPage, type PDFFont, type PDFPage } from "pdf-lib";
import { baseName } from "@/lib/utils";
import { ToolError } from "../types";
import { createPdf, loadPdf, outName, requireOne, rotationOf, savePdf, toUserSpace, visualSize, type PdfInput, type PdfOp } from "./common";
import { parsePageSet } from "./ranges";

export type Position = "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

/** Paper sizes in PDF points (1/72 inch), portrait. */
export const PAPER: Record<string, { label: string; width: number; height: number }> = {
  a4: { label: "A4", width: 595.28, height: 841.89 },
  letter: { label: "Letter", width: 612, height: 792 },
  legal: { label: "Legal", width: 612, height: 1008 },
  a3: { label: "A3", width: 841.89, height: 1190.55 },
  a5: { label: "A5", width: 419.53, height: 595.28 },
};

const MM = 72 / 25.4;

/**
 * The standard PDF fonts only cover Windows-1252. Characters outside it are replaced with "?"
 * and reported so the user knows.
 */
export function fitToFont(font: PDFFont, text: string, missing: Set<string>): string {
  const supported = new Set(font.getCharacterSet());
  return [...text]
    .map((ch) => {
      if (ch === "\n" || supported.has(ch.codePointAt(0)!)) return ch;
      missing.add(ch);
      return "?";
    })
    .join("");
}

const missingNotice = (missing: Set<string>) =>
  missing.size
    ? `These characters aren’t in the built-in PDF font and were replaced with “?”: ${[...missing].slice(0, 20).join(" ")}`
    : undefined;

export function hexColor(hex: string) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  const n = m ? parseInt(m[1], 16) : 0;
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
}

interface LabelStyle {
  font: PDFFont;
  size: number;
  margin: number;
  color?: ReturnType<typeof rgb>;
  opacity?: number;
}

/** Draws a single line of text at a corner or edge of the page as it is displayed. */
export function drawLabel(page: PDFPage, text: string, position: Position, s: LabelStyle): void {
  if (!text) return;
  const { width: VW, height: VH } = visualSize(page);
  const tw = s.font.widthOfTextAtSize(text, s.size);
  const [v, h] = position.split("-") as ["top" | "bottom", "left" | "center" | "right"];
  const vx = h === "left" ? s.margin : h === "center" ? (VW - tw) / 2 : VW - s.margin - tw;
  const vy = v === "bottom" ? s.margin : VH - s.margin - s.font.heightAtSize(s.size, { descender: false });
  const { x, y, rotate } = toUserSpace(page, vx, vy);
  page.drawText(text, { x, y, size: s.size, font: s.font, color: s.color ?? rgb(0, 0, 0), opacity: s.opacity, rotate: degrees(rotate) });
}

const POSITIONS: Position[] = ["top-left", "top-center", "top-right", "bottom-left", "bottom-center", "bottom-right"];
function position(p: string): Position {
  if (!POSITIONS.includes(p as Position)) throw new ToolError("Choose where to place the text.");
  return p as Position;
}

export function formatPageLabel(format: string, n: number, total: number): string {
  return format.replace(/\{n\}|\{page\}/g, String(n)).replace(/\{total\}|\{pages\}/g, String(total));
}

async function stampPages(
  input: PdfInput,
  pageSpec: string,
  draw: (page: PDFPage, index: number, ctx: { font: PDFFont; total: number; missing: Set<string> }) => void,
  suffix: string,
) {
  const doc = await loadPdf(input);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const total = doc.getPageCount();
  const targets = new Set(pageSpec.trim() ? parsePageSet(pageSpec, total) : doc.getPageIndices());
  const missing = new Set<string>();
  doc.getPages().forEach((page, i) => targets.has(i) && draw(page, i, { font, total, missing }));
  return { files: [await savePdf(doc, outName(input, suffix))], notice: missingNotice(missing) };
}

export const pageNumbers: PdfOp<{ format: string; position: string; start: number; size: number; skipFirst: boolean }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const start = Math.round(o.start);
  if (!Number.isFinite(start)) throw new ToolError("Enter a starting number.");
  return stampPages(
    input,
    "",
    (page, i, { font, total }) => {
      if (o.skipFirst && i === 0) return;
      const offset = o.skipFirst ? 1 : 0;
      const label = formatPageLabel(o.format, start + i - offset, start + total - 1 - offset);
      drawLabel(page, label, position(o.position), { font, size: o.size, margin: 28 });
    },
    "numbered",
  );
};

export function formatDate(date: Date, style: string): string {
  if (style === "long") return date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  if (style === "us") return date.toLocaleDateString("en-US", { month: "2-digit", day: "2-digit", year: "numeric" });
  if (style === "eu") return date.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}

export const addDate: PdfOp<{ text: string; style: string; position: string; size: number; pages: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const label = o.text.trim() || formatDate(new Date(), o.style);
  return stampPages(
    input,
    o.pages,
    (page, _i, { font, missing }) => drawLabel(page, fitToFont(font, label, missing), position(o.position), { font, size: o.size, margin: 28 }),
    "dated",
  );
};

export const headerFooter: PdfOp<{ header: string; headerAlign: string; footer: string; footerAlign: string; size: number; skipFirst: boolean }> = async (
  inputs,
  o,
) => {
  const input = requireOne(inputs);
  if (!o.header.trim() && !o.footer.trim()) throw new ToolError("Enter a header, a footer or both.");
  const fill = (t: string, n: number, total: number) =>
    formatPageLabel(t, n, total).replace(/\{date\}/g, formatDate(new Date(), "iso")).replace(/\{file\}/g, baseName(input.name));
  return stampPages(
    input,
    "",
    (page, i, { font, total, missing }) => {
      if (o.skipFirst && i === 0) return;
      const style = { font, size: o.size, margin: 28, color: rgb(0.2, 0.2, 0.2) };
      drawLabel(page, fitToFont(font, fill(o.header, i + 1, total), missing), position(`top-${o.headerAlign}`), style);
      drawLabel(page, fitToFont(font, fill(o.footer, i + 1, total), missing), position(`bottom-${o.footerAlign}`), style);
    },
    "header-footer",
  );
};

export const bates: PdfOp<{ prefix: string; start: number; digits: number; suffix: string; position: string }> = async (inputs, o) => {
  if (!inputs.length) throw new ToolError("Add a PDF first.");
  let n = Math.round(o.start);
  if (!(n >= 0)) throw new ToolError("The starting number must be 0 or more.");
  const files = [];
  let first = "";
  let last = "";
  const missing = new Set<string>();
  for (const input of inputs) {
    const doc = await loadPdf(input);
    const font = await doc.embedFont(StandardFonts.HelveticaBold);
    for (const page of doc.getPages()) {
      const label = fitToFont(font, `${o.prefix}${String(n).padStart(Math.round(o.digits), "0")}${o.suffix}`, missing);
      first ||= label;
      last = label;
      drawLabel(page, label, position(o.position), { font, size: 10, margin: 20 });
      n++;
    }
    files.push(await savePdf(doc, outName(input, "bates")));
  }
  return { files, notice: [`Numbered ${first} to ${last}.`, missingNotice(missing)].filter(Boolean).join(" ") };
};

export const watermark: PdfOp<{ text: string; size: number; opacity: number; angle: number; color: string; pages: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  if (!o.text.trim()) throw new ToolError("Enter the watermark text.");
  const doc = await loadPdf(input);
  const font = await doc.embedFont(StandardFonts.HelveticaBold);
  const missing = new Set<string>();
  const text = fitToFont(font, o.text.trim(), missing);
  const targets = new Set(o.pages.trim() ? parsePageSet(o.pages, doc.getPageCount()) : doc.getPageIndices());
  const a = (o.angle * Math.PI) / 180;
  for (const [i, page] of doc.getPages().entries()) {
    if (!targets.has(i)) continue;
    const { width, height } = visualSize(page);
    const size = Math.min(o.size, (Math.hypot(width, height) * 0.8 * o.size) / Math.max(1, font.widthOfTextAtSize(text, o.size)));
    const tw = font.widthOfTextAtSize(text, size);
    const th = font.heightAtSize(size, { descender: false });
    // Start point so that the rotated text is centred on the page.
    const vx = width / 2 - (Math.cos(a) * tw) / 2 + (Math.sin(a) * th) / 2;
    const vy = height / 2 - (Math.sin(a) * tw) / 2 - (Math.cos(a) * th) / 2;
    const p = toUserSpace(page, vx, vy);
    page.drawText(text, { x: p.x, y: p.y, size, font, color: hexColor(o.color), opacity: o.opacity / 100, rotate: degrees(p.rotate + o.angle) });
  }
  return { files: [await savePdf(doc, outName(input, "watermarked"))], notice: missingNotice(missing) };
};

export const margins: PdfOp<{ mm: number }> = async (inputs, o) => {
  const input = requireOne(inputs);
  if (!(o.mm > 0 && o.mm <= 100)) throw new ToolError("Margin must be between 1 and 100 mm.");
  const doc = await loadPdf(input);
  const m = o.mm * MM;
  for (const page of doc.getPages()) {
    const b = page.getCropBox();
    page.setMediaBox(b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m);
    page.setCropBox(b.x - m, b.y - m, b.width + 2 * m, b.height + 2 * m);
  }
  return { files: [await savePdf(doc, outName(input, "margins"))] };
};

/** Draws an embedded page, honouring its original rotation, scaled to fit and centred in a box. */
export function placeEmbedded(target: PDFPage, page: PDFEmbeddedPage, rotation: number, box: { x: number; y: number; w: number; h: number }) {
  const r = rotation % 360;
  const [vw, vh] = r % 180 === 0 ? [page.width, page.height] : [page.height, page.width];
  const s = Math.min(box.w / vw, box.h / vh);
  const dw = vw * s;
  const dh = vh * s;
  const ox = box.x + (box.w - dw) / 2;
  const oy = box.y + (box.h - dh) / 2;
  const origin = r === 90 ? [ox, oy + dh] : r === 180 ? [ox + dw, oy + dh] : r === 270 ? [ox + dw, oy] : [ox, oy];
  target.drawPage(page, { x: origin[0], y: origin[1], xScale: s, yScale: s, rotate: degrees(-r) });
}

async function embedAll(out: PDFDocument, src: PDFDocument) {
  const pages = src.getPages();
  const boxes = pages.map((p) => {
    const b = p.getCropBox();
    return { left: b.x, bottom: b.y, right: b.x + b.width, top: b.y + b.height };
  });
  const embedded = await out.embedPages(pages, boxes);
  return embedded.map((e, i) => ({ page: e, rotation: rotationOf(pages[i]), size: visualSize(pages[i]) }));
}

export const resize: PdfOp<{ paper: string; orientation: string; marginMm: number }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const paper = PAPER[o.paper];
  if (!paper) throw new ToolError("Choose a paper size.");
  const src = await loadPdf(input);
  const out = await createPdf();
  const m = Math.max(0, o.marginMm) * MM;
  for (const e of await embedAll(out, src)) {
    const landscape = o.orientation === "landscape" || (o.orientation === "auto" && e.size.width > e.size.height);
    const [w, h] = landscape ? [paper.height, paper.width] : [paper.width, paper.height];
    const page = out.addPage([w, h]);
    placeEmbedded(page, e.page, e.rotation, { x: m, y: m, w: w - 2 * m, h: h - 2 * m });
  }
  return { files: [await savePdf(out, outName(input, paper.label.toLowerCase()))] };
};

export const N_UP_GRID: Record<string, { cols: number; rows: number; landscape: boolean }> = {
  "2": { cols: 2, rows: 1, landscape: true },
  "4": { cols: 2, rows: 2, landscape: false },
  "6": { cols: 3, rows: 2, landscape: true },
  "9": { cols: 3, rows: 3, landscape: false },
  "16": { cols: 4, rows: 4, landscape: false },
};

export const nUp: PdfOp<{ perSheet: string; paper: string; borders: boolean }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const grid = N_UP_GRID[o.perSheet];
  const paper = PAPER[o.paper];
  if (!grid || !paper) throw new ToolError("Choose pages per sheet and a paper size.");
  const src = await loadPdf(input);
  const out = await createPdf();
  const [W, H] = grid.landscape ? [paper.height, paper.width] : [paper.width, paper.height];
  const margin = 18;
  const gap = 8;
  const cw = (W - 2 * margin - gap * (grid.cols - 1)) / grid.cols;
  const ch = (H - 2 * margin - gap * (grid.rows - 1)) / grid.rows;
  const per = grid.cols * grid.rows;
  const embedded = await embedAll(out, src);
  let sheet: PDFPage | null = null;
  embedded.forEach((e, i) => {
    const slot = i % per;
    if (slot === 0) sheet = out.addPage([W, H]);
    const col = slot % grid.cols;
    const row = Math.floor(slot / grid.cols);
    const box = { x: margin + col * (cw + gap), y: H - margin - (row + 1) * ch - row * gap, w: cw, h: ch };
    placeEmbedded(sheet!, e.page, e.rotation, box);
    if (o.borders) sheet!.drawRectangle({ x: box.x, y: box.y, width: box.w, height: box.h, borderColor: rgb(0.75, 0.75, 0.75), borderWidth: 0.5 });
  });
  return { files: [await savePdf(out, outName(input, `${o.perSheet}-up`))] };
};

/** Page order for saddle-stitched booklets; -1 is a blank page. Returns [left, right] per sheet side. */
export function bookletOrder(pageCount: number): [number, number][] {
  const n = Math.ceil(pageCount / 4) * 4;
  const at = (i: number) => (i < pageCount ? i : -1);
  const sides: [number, number][] = [];
  for (let s = 0; s < n / 4; s++) {
    sides.push([at(n - 1 - 2 * s), at(2 * s)]);
    sides.push([at(2 * s + 1), at(n - 2 - 2 * s)]);
  }
  return sides;
}

export const booklet: PdfOp<{ paper: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const out = await createPdf();
  const embedded = await embedAll(out, src);
  const largest = embedded.reduce((a, e) => ({ width: Math.max(a.width, e.size.width), height: Math.max(a.height, e.size.height) }), { width: 0, height: 0 });
  const paper = PAPER[o.paper];
  const [W, H] = paper ? [paper.height, paper.width] : [largest.width * 2, largest.height];
  for (const [left, right] of bookletOrder(embedded.length)) {
    const sheet = out.addPage([W, H]);
    for (const [slot, idx] of [left, right].entries()) {
      if (idx < 0) continue;
      const e = embedded[idx];
      placeEmbedded(sheet, e.page, e.rotation, { x: (slot * W) / 2, y: 0, w: W / 2, h: H });
    }
  }
  const blanks = Math.ceil(embedded.length / 4) * 4 - embedded.length;
  return {
    files: [await savePdf(out, outName(input, "booklet"))],
    notice: `Print double-sided, flipping on the short edge, then fold the stack in half.${blanks ? ` ${blanks} blank page${blanks === 1 ? " was" : "s were"} added at the end.` : ""}`,
  };
};
