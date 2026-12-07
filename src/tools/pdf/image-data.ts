import { unzlibSync } from "fflate";
import { PDFArray, PDFBool, PDFDict, PDFName, PDFNumber, PDFRawStream, PDFRef, PDFString, PDFHexString, type PDFContext, type PDFObject } from "pdf-lib";

/** An image XObject found in a PDF. */
export interface PdfImage {
  ref: PDFRef;
  stream: PDFRawStream;
  width: number;
  height: number;
  filters: string[];
  colorSpace: string;
  bpc: number;
  /** Encoded size inside the file. */
  bytes: number;
  isMask: boolean;
}

const nameOf = (o: PDFObject | undefined) => (o instanceof PDFName ? o.decodeText() : undefined);
const num = (o: PDFObject | undefined) => (o instanceof PDFNumber ? o.asNumber() : undefined);

export function lookup(ctx: PDFContext, o: PDFObject | undefined): PDFObject | undefined {
  return o instanceof PDFRef ? ctx.lookup(o) : o;
}

export function filtersOf(ctx: PDFContext, dict: PDFDict): string[] {
  const f = lookup(ctx, dict.get(PDFName.of("Filter")));
  if (f instanceof PDFName) return [f.decodeText()];
  if (f instanceof PDFArray) return f.asArray().map((x) => nameOf(lookup(ctx, x)) ?? "?");
  return [];
}

/** Short colour-space label, e.g. "DeviceRGB", "ICCBased (3)", "Indexed". */
export function colorSpaceLabel(ctx: PDFContext, cs: PDFObject | undefined): string {
  const v = lookup(ctx, cs);
  if (v instanceof PDFName) return v.decodeText();
  if (v instanceof PDFArray) {
    const head = nameOf(lookup(ctx, v.get(0))) ?? "?";
    if (head === "ICCBased") {
      const s = lookup(ctx, v.get(1));
      const n = s instanceof PDFRawStream ? num(s.dict.get(PDFName.of("N"))) : undefined;
      return n ? `ICCBased (${n})` : "ICCBased";
    }
    return head;
  }
  return "—";
}

/** Every image XObject in the document, once per object. */
export function findImages(ctx: PDFContext): PdfImage[] {
  const masks = new Set<string>();
  const images: PdfImage[] = [];
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const d = obj.dict;
    if (nameOf(d.get(PDFName.of("Subtype"))) !== "Image") continue;
    const smask = d.get(PDFName.of("SMask"));
    if (smask instanceof PDFRef) masks.add(smask.toString());
    images.push({
      ref,
      stream: obj,
      width: num(lookup(ctx, d.get(PDFName.of("Width")))) ?? 0,
      height: num(lookup(ctx, d.get(PDFName.of("Height")))) ?? 0,
      filters: filtersOf(ctx, d),
      colorSpace: colorSpaceLabel(ctx, d.get(PDFName.of("ColorSpace"))),
      bpc: num(lookup(ctx, d.get(PDFName.of("BitsPerComponent")))) ?? 0,
      bytes: obj.contents.length,
      isMask: lookup(ctx, d.get(PDFName.of("ImageMask"))) === PDFBool.True,
    });
  }
  for (const img of images) if (masks.has(img.ref.toString())) img.isMask = true;
  return images;
}

/** Reverses PNG row predictors (PDF Predictor >= 10). */
export function unpredictPng(data: Uint8Array, rowBytes: number, bpp: number): Uint8Array {
  const rows = Math.floor(data.length / (rowBytes + 1));
  const out = new Uint8Array(rows * rowBytes);
  for (let y = 0; y < rows; y++) {
    const type = data[y * (rowBytes + 1)];
    const src = y * (rowBytes + 1) + 1;
    const dst = y * rowBytes;
    for (let x = 0; x < rowBytes; x++) {
      const raw = data[src + x];
      const a = x >= bpp ? out[dst + x - bpp] : 0;
      const b = y > 0 ? out[dst - rowBytes + x] : 0;
      const c = x >= bpp && y > 0 ? out[dst - rowBytes + x - bpp] : 0;
      let v: number;
      if (type === 0) v = raw;
      else if (type === 1) v = raw + a;
      else if (type === 2) v = raw + b;
      else if (type === 3) v = raw + ((a + b) >> 1);
      else if (type === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a);
        const pb = Math.abs(p - b);
        const pc = Math.abs(p - c);
        v = raw + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      } else throw new Error(`Unknown PNG filter ${type}`);
      out[dst + x] = v & 255;
    }
  }
  return out;
}

/** Expands 1, 2 or 4-bit samples to one byte each (rows are byte-aligned). */
function unpackBits(data: Uint8Array, width: number, height: number, comps: number, bpc: number): Uint8Array {
  if (bpc === 8) return data;
  const rowBytes = Math.ceil((width * comps * bpc) / 8);
  const out = new Uint8Array(width * height * comps);
  const max = (1 << bpc) - 1;
  for (let y = 0; y < height; y++) {
    for (let i = 0; i < width * comps; i++) {
      const bit = i * bpc;
      const byte = data[y * rowBytes + (bit >> 3)];
      out[y * width * comps + i] = (byte >> (8 - bpc - (bit & 7))) & max;
    }
  }
  return out;
}

export interface RawPixels {
  pixels: Uint8Array;
  width: number;
  height: number;
  channels: 1 | 3;
}

function bytesOf(ctx: PDFContext, o: PDFObject | undefined): Uint8Array | undefined {
  const v = lookup(ctx, o);
  if (v instanceof PDFString || v instanceof PDFHexString) return v.asBytes();
  if (v instanceof PDFRawStream) {
    const f = filtersOf(ctx, v.dict);
    if (!f.length) return v.contents;
    if (f.length === 1 && f[0] === "FlateDecode") return unzlibSync(v.contents);
  }
  return undefined;
}

/**
 * Decodes a Flate-compressed or uncompressed image into 8-bit gray or RGB pixels.
 * Returns null for encodings this does not handle (JPEG, JPX, CCITT, Lab, Separation…).
 */
export function decodeRawImage(ctx: PDFContext, img: PdfImage): RawPixels | null {
  const d = img.stream.dict;
  if (img.isMask || img.width <= 0 || img.height <= 0) return null;
  if (img.filters.length > 1 || (img.filters.length === 1 && img.filters[0] !== "FlateDecode")) return null;
  if (d.get(PDFName.of("Decode"))) return null;
  if (![1, 2, 4, 8].includes(img.bpc)) return null;

  const csObj = lookup(ctx, d.get(PDFName.of("ColorSpace")));
  let comps: number;
  let palette: { bytes: Uint8Array; baseComps: number } | null = null;
  const label = img.colorSpace;
  if (label === "DeviceGray" || label === "CalGray" || label === "ICCBased (1)") comps = 1;
  else if (label === "DeviceRGB" || label === "CalRGB" || label === "ICCBased (3)") comps = 3;
  else if (label === "DeviceCMYK" || label === "ICCBased (4)") comps = 4;
  else if (label === "Indexed" && csObj instanceof PDFArray) {
    const base = colorSpaceLabel(ctx, csObj.get(1));
    const baseComps = base.includes("Gray") || base === "ICCBased (1)" ? 1 : base.includes("RGB") || base === "ICCBased (3)" ? 3 : 0;
    const bytes = bytesOf(ctx, csObj.get(3));
    if (!baseComps || !bytes) return null;
    palette = { bytes, baseComps };
    comps = 1;
  } else return null;
  if (comps === 4 && img.bpc !== 8) return null;

  let data: Uint8Array;
  try {
    data = img.filters.length ? unzlibSync(img.stream.contents) : img.stream.contents;
  } catch {
    return null;
  }
  const parms = lookup(ctx, d.get(PDFName.of("DecodeParms")));
  const predictor = parms instanceof PDFDict ? (num(lookup(ctx, parms.get(PDFName.of("Predictor")))) ?? 1) : 1;
  const rowBytes = Math.ceil((img.width * comps * img.bpc) / 8);
  if (predictor >= 10) data = unpredictPng(data, rowBytes, Math.max(1, Math.ceil((comps * img.bpc) / 8)));
  else if (predictor !== 1) return null;
  if (data.length < rowBytes * img.height) return null;

  const samples = unpackBits(data, img.width, img.height, comps, img.bpc);
  const n = img.width * img.height;

  if (palette) {
    const out = new Uint8Array(n * palette.baseComps);
    for (let i = 0; i < n; i++) {
      const idx = samples[i] * palette.baseComps;
      for (let c = 0; c < palette.baseComps; c++) out[i * palette.baseComps + c] = palette.bytes[idx + c] ?? 0;
    }
    return { pixels: out, width: img.width, height: img.height, channels: palette.baseComps as 1 | 3 };
  }
  if (comps === 1 && img.bpc !== 8) {
    const scale = 255 / ((1 << img.bpc) - 1);
    const out = new Uint8Array(n);
    for (let i = 0; i < n; i++) out[i] = Math.round(samples[i] * scale);
    return { pixels: out, width: img.width, height: img.height, channels: 1 };
  }
  if (comps === 4) {
    // Naive CMYK → RGB; good enough for previews and extraction, not for print proofing.
    const out = new Uint8Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = 255 - samples[i * 4 + 3];
      out[i * 3] = ((255 - samples[i * 4]) * k) / 255;
      out[i * 3 + 1] = ((255 - samples[i * 4 + 1]) * k) / 255;
      out[i * 3 + 2] = ((255 - samples[i * 4 + 2]) * k) / 255;
    }
    return { pixels: out, width: img.width, height: img.height, channels: 3 };
  }
  return { pixels: samples.subarray(0, n * comps), width: img.width, height: img.height, channels: comps as 1 | 3 };
}
