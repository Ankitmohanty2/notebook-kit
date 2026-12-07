import { StandardFonts, rgb, type PDFImage } from "pdf-lib";
import { detectFromBytes } from "@/lib/files/detect";
import { baseName } from "@/lib/utils";
import { ToolError } from "../types";
import { createPdf, savePdf, type PdfOp } from "./common";
import { fitToFont, PAPER } from "./stamp";

const MM = 72 / 25.4;

/** EXIF orientation (1–8) of a JPEG, or 1 when absent. */
export function jpegOrientation(b: Uint8Array): number {
  if (b[0] !== 0xff || b[1] !== 0xd8) return 1;
  let i = 2;
  while (i + 4 < b.length && b[i] === 0xff) {
    const marker = b[i + 1];
    const len = (b[i + 2] << 8) | b[i + 3];
    if (marker === 0xe1 && String.fromCharCode(...b.subarray(i + 4, i + 8)) === "Exif") {
      const t = i + 10;
      const le = b[t] === 0x49;
      const u16 = (o: number) => (le ? b[o] | (b[o + 1] << 8) : (b[o] << 8) | b[o + 1]);
      const u32 = (o: number) => (le ? (b[o] | (b[o + 1] << 8) | (b[o + 2] << 16) | (b[o + 3] << 24)) >>> 0 : ((b[o] << 24) | (b[o + 1] << 16) | (b[o + 2] << 8) | b[o + 3]) >>> 0);
      const ifd = t + u32(t + 4);
      const entries = u16(ifd);
      for (let e = 0; e < entries; e++) {
        const at = ifd + 2 + e * 12;
        if (at + 12 > b.length) break;
        if (u16(at) === 0x0112) {
          const v = u16(at + 8);
          return v >= 1 && v <= 8 ? v : 1;
        }
      }
      return 1;
    }
    if (marker === 0xda) break;
    i += 2 + len;
  }
  return 1;
}

export const imagesToPdf: PdfOp<{ paper: string; orientation: string; marginMm: number }> = async (inputs, o, { progress, codec }) => {
  if (!inputs.length) throw new ToolError("Add at least one image.");
  const doc = await createPdf();
  const m = Math.max(0, o.marginMm) * MM;
  for (const [i, input] of inputs.entries()) {
    progress(i, inputs.length, `Adding ${input.name}`);
    const kind = detectFromBytes(input.bytes.subarray(0, 64), input.name);
    let image: PDFImage;
    try {
      if (kind.mime === "image/png") image = await doc.embedPng(input.bytes);
      else if (kind.mime === "image/jpeg" && jpegOrientation(input.bytes) === 1) image = await doc.embedJpg(input.bytes);
      else if (kind.kind === "image" && codec) {
        const converted = await codec.toEmbeddable(input.bytes, kind.mime);
        image = converted.format === "png" ? await doc.embedPng(converted.bytes) : await doc.embedJpg(converted.bytes);
      } else throw new Error("unsupported");
    } catch {
      throw new ToolError(`${input.name} couldn’t be read as an image this browser supports.`);
    }
    const paper = PAPER[o.paper];
    let w: number;
    let h: number;
    if (!paper) {
      // "Fit" pages: 96 dpi, the size the image appears at in a browser.
      [w, h] = [image.width * 0.75 + 2 * m, image.height * 0.75 + 2 * m];
    } else {
      const landscape = o.orientation === "landscape" || (o.orientation === "auto" && image.width > image.height);
      [w, h] = landscape ? [paper.height, paper.width] : [paper.width, paper.height];
    }
    const page = doc.addPage([w, h]);
    const s = Math.min((w - 2 * m) / image.width, (h - 2 * m) / image.height);
    const dw = image.width * s;
    const dh = image.height * s;
    page.drawImage(image, { x: (w - dw) / 2, y: (h - dh) / 2, width: dw, height: dh });
  }
  progress(inputs.length, inputs.length, "Saving");
  const name = inputs.length === 1 ? `${baseName(inputs[0].name)}.pdf` : "images.pdf";
  return { files: [await savePdf(doc, name)] };
};

const FONTS = { helvetica: StandardFonts.Helvetica, times: StandardFonts.TimesRoman, courier: StandardFonts.Courier } as const;

/** Wraps a paragraph to lines no wider than `max`, breaking long words when needed. */
export function wrapLine(line: string, measure: (s: string) => number, max: number): string[] {
  if (!line) return [""];
  const out: string[] = [];
  let current = "";
  for (const word of line.split(/(\s+)/)) {
    if (!word) continue;
    const next = current + word;
    if (measure(next) <= max) {
      current = next;
      continue;
    }
    if (current.trim()) out.push(current.trimEnd());
    current = word.trimStart();
    while (measure(current) > max && current.length > 1) {
      let cut = current.length - 1;
      while (cut > 1 && measure(current.slice(0, cut)) > max) cut--;
      out.push(current.slice(0, cut));
      current = current.slice(cut);
    }
  }
  out.push(current.trimEnd());
  return out;
}

export const textToPdf: PdfOp<{ text: string; font: string; size: number; paper: string; marginMm: number }> = async (inputs, o) => {
  const source = inputs[0] ? new TextDecoder().decode(inputs[0].bytes) : o.text;
  if (!source.trim()) throw new ToolError("Type or open some text first.");
  const paper = PAPER[o.paper] ?? PAPER.a4;
  const doc = await createPdf();
  const font = await doc.embedFont(FONTS[o.font as keyof typeof FONTS] ?? StandardFonts.Helvetica);
  const missing = new Set<string>();
  const clean = fitToFont(font, source.replace(/\r\n?/g, "\n").replace(/\t/g, "    "), missing);
  const m = o.marginMm * MM;
  const maxW = paper.width - 2 * m;
  const lineH = o.size * 1.35;
  const lines = clean.split("\n").flatMap((l) => wrapLine(l, (s) => font.widthOfTextAtSize(s, o.size), maxW));
  const perPage = Math.max(1, Math.floor((paper.height - 2 * m) / lineH));
  for (let i = 0; i < lines.length; i += perPage) {
    const page = doc.addPage([paper.width, paper.height]);
    lines.slice(i, i + perPage).forEach((l, k) => {
      if (l) page.drawText(l, { x: m, y: paper.height - m - o.size - k * lineH, size: o.size, font, color: rgb(0, 0, 0) });
    });
  }
  const name = inputs[0] ? `${baseName(inputs[0].name)}.pdf` : "text.pdf";
  return {
    files: [await savePdf(doc, name)],
    notice: missing.size
      ? `The built-in PDF fonts only cover Western European characters. Replaced with “?”: ${[...missing].slice(0, 20).join(" ")}`
      : undefined,
  };
};
