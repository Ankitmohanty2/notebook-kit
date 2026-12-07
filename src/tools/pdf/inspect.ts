import { unzlibSync } from "fflate";
import {
  EncryptedPDFError,
  PDFArray,
  PDFBool,
  PDFDict,
  PDFDocument,
  PDFName,
  PDFRawStream,
  PDFRef,
  PDFString,
  PDFHexString,
  type PDFContext,
  type PDFObject,
} from "pdf-lib";
import { encodePng } from "@/lib/png";
import { baseName, formatBytes, formatNumber } from "@/lib/utils";
import { ToolError } from "../types";
import { assertReadable, isPdf, loadPdf, outName, requireOne, rotationOf, savePdf, visualSize, type OutputFile, type PdfInput, type PdfOp } from "./common";
import { decodeRawImage, filtersOf, findImages, lookup } from "./image-data";
import { PAPER } from "./stamp";

/** Loads for reading only; encrypted files are opened so their structure can still be reported. */
async function loadForInspection(input: PdfInput): Promise<{ doc: PDFDocument; encrypted: boolean }> {
  if (!isPdf(input.bytes)) throw new ToolError(`${input.name} isn’t a PDF (it doesn’t start with a PDF header).`);
  try {
    const doc = await PDFDocument.load(input.bytes, { updateMetadata: false, ignoreEncryption: true });
    assertReadable(doc, input);
    return { doc, encrypted: doc.isEncrypted };
  } catch (e) {
    if (e instanceof ToolError) throw e;
    if (e instanceof EncryptedPDFError) throw new ToolError(`${input.name} is encrypted in a way that can’t be read.`);
    throw new ToolError(`${input.name} couldn’t be read as a PDF. It may be damaged or incomplete.`);
  }
}

const text = (v: string | undefined | null) => (v && v.trim() ? v : "—");
const date = (d: Date | undefined) => (d && !Number.isNaN(d.getTime()) ? d.toISOString().replace("T", " ").slice(0, 19) + " UTC" : "—");
const nameOf = (o: PDFObject | undefined) => (o instanceof PDFName ? o.decodeText() : undefined);

function infoRows(doc: PDFDocument): [string, string][] {
  return [
    ["Title", text(doc.getTitle())],
    ["Author", text(doc.getAuthor())],
    ["Subject", text(doc.getSubject())],
    ["Keywords", text(doc.getKeywords())],
    ["Creator (app)", text(doc.getCreator())],
    ["Producer", text(doc.getProducer())],
    ["Created", date(doc.getCreationDate())],
    ["Modified", date(doc.getModificationDate())],
  ];
}

function xmpOf(doc: PDFDocument): string | null {
  const m = lookup(doc.context, doc.catalog.get(PDFName.of("Metadata")));
  if (!(m instanceof PDFRawStream)) return null;
  try {
    const f = filtersOf(doc.context, m.dict);
    const bytes = f.length === 0 ? m.contents : f.length === 1 && f[0] === "FlateDecode" ? unzlibSync(m.contents) : null;
    return bytes ? new TextDecoder().decode(bytes) : null;
  } catch {
    return null;
  }
}

export const metadata: PdfOp<{ title: string; author: string; subject: string; keywords: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const changes = Object.entries(o).filter(([, v]) => typeof v === "string" && v.trim());
  if (!changes.length) {
    const { doc } = await loadForInspection(input);
    const xmp = xmpOf(doc);
    return {
      files: [],
      report: [
        { title: "Document information", rows: infoRows(doc) },
        { title: "XMP metadata", rows: [["Present", xmp ? `Yes, ${formatBytes(xmp.length)}` : "No"]] },
      ],
      notice: "Fill in any field in the settings to change it, then run again to download the updated PDF.",
    };
  }
  const doc = await loadPdf(input);
  if (o.title.trim()) doc.setTitle(o.title.trim(), { showInWindowTitleBar: true });
  if (o.author.trim()) doc.setAuthor(o.author.trim());
  if (o.subject.trim()) doc.setSubject(o.subject.trim());
  if (o.keywords.trim()) doc.setKeywords(o.keywords.split(",").map((k) => k.trim()).filter(Boolean));
  doc.setModificationDate(new Date());
  return {
    files: [await savePdf(doc, outName(input, "edited"))],
    report: [{ title: "New document information", rows: infoRows(doc) }],
  };
};

/** Clears the Info dictionary and removes XMP metadata from the catalog and pages. */
export function stripMetadata(doc: PDFDocument): void {
  const infoRef = doc.context.trailerInfo.Info;
  const info = infoRef ? lookup(doc.context, infoRef) : undefined;
  if (info instanceof PDFDict) for (const key of info.keys()) info.delete(key);
  doc.catalog.delete(PDFName.of("Metadata"));
  for (const page of doc.getPages()) {
    page.node.delete(PDFName.of("Metadata"));
    page.node.delete(PDFName.of("PieceInfo"));
  }
  doc.catalog.delete(PDFName.of("PieceInfo"));
}

export const removeMetadata: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const doc = await loadPdf(input);
  const before = infoRows(doc).filter(([, v]) => v !== "—");
  const hadXmp = !!xmpOf(doc);
  stripMetadata(doc);
  return {
    files: [await savePdf(doc, outName(input, "clean"))],
    report: [
      {
        title: "Removed",
        rows: [...before, ["XMP metadata", hadXmp ? "Removed" : "None found"]],
      },
    ],
    notice: before.length || hadXmp ? undefined : "This PDF had no document metadata to remove.",
  };
};

export function paperName(width: number, height: number): string {
  const [w, h] = width <= height ? [width, height] : [height, width];
  for (const p of Object.values(PAPER)) if (Math.abs(p.width - w) < 3 && Math.abs(p.height - h) < 3) return p.label;
  return "Custom";
}

const mm = (pt: number) => (pt * 25.4) / 72;

export const pageDimensions: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc } = await loadForInspection(input);
  const rows = doc.getPages().map((page, i) => {
    const { width, height } = visualSize(page);
    const media = page.getMediaBox();
    const crop = page.getCropBox();
    const cropped = media.width !== crop.width || media.height !== crop.height;
    return [
      String(i + 1),
      `${formatNumber(mm(width), 1)} × ${formatNumber(mm(height), 1)} mm`,
      `${formatNumber(width / 72, 2)} × ${formatNumber(height / 72, 2)} in`,
      paperName(width, height),
      width > height ? "Landscape" : width < height ? "Portrait" : "Square",
      `${rotationOf(page)}°`,
      cropped ? "Cropped" : "—",
    ];
  });
  return {
    files: [],
    report: [{ title: `${rows.length} page${rows.length === 1 ? "" : "s"}`, table: { columns: ["Page", "Size", "Inches", "Paper", "Orientation", "Rotation", "Crop box"], rows } }],
  };
};

export const pageCounter: PdfOp = async (inputs) => {
  if (!inputs.length) throw new ToolError("Add at least one PDF.");
  const rows: string[][] = [];
  let total = 0;
  for (const input of inputs) {
    const { doc } = await loadForInspection(input);
    const sizes = new Map<string, number>();
    let portrait = 0;
    for (const page of doc.getPages()) {
      const { width, height } = visualSize(page);
      const key = paperName(width, height);
      sizes.set(key, (sizes.get(key) ?? 0) + 1);
      if (height >= width) portrait++;
    }
    const n = doc.getPageCount();
    total += n;
    rows.push([
      input.name,
      formatNumber(n),
      [...sizes].map(([k, v]) => `${k} ×${v}`).join(", "),
      `${portrait} portrait, ${n - portrait} landscape`,
      formatBytes(input.bytes.length),
    ]);
  }
  return {
    files: [],
    report: [
      { title: "Total", rows: [["Pages", formatNumber(total)], ["Files", formatNumber(inputs.length)]] },
      { title: "Per file", table: { columns: ["File", "Pages", "Paper", "Orientation", "Size"], rows } },
    ],
  };
};

function countFormFields(doc: PDFDocument): number {
  try {
    return doc.getForm().getFields().length;
  } catch {
    return 0;
  }
}

function hasJavaScript(ctx: PDFContext): boolean {
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    const d = obj instanceof PDFDict ? obj : obj instanceof PDFRawStream ? obj.dict : null;
    if (d && (nameOf(d.get(PDFName.of("S"))) === "JavaScript" || d.has(PDFName.of("JS")))) return true;
  }
  return false;
}

function headerVersion(bytes: Uint8Array): string {
  const head = new TextDecoder("latin1").decode(bytes.subarray(0, 1024));
  return /%PDF-(\d\.\d)/.exec(head)?.[1] ?? "unknown";
}

function versionRows(input: PdfInput, doc: PDFDocument, encrypted: boolean): [string, string][] {
  const header = headerVersion(input.bytes);
  const catalogVersion = nameOf(doc.catalog.get(PDFName.of("Version")));
  const markInfo = lookup(doc.context, doc.catalog.get(PDFName.of("MarkInfo")));
  const tagged = (markInfo instanceof PDFDict && markInfo.get(PDFName.of("Marked")) === PDFBool.True) || doc.catalog.has(PDFName.of("StructTreeRoot"));
  const linearized = new TextDecoder("latin1").decode(input.bytes.subarray(0, 2048)).includes("/Linearized");
  const xmp = xmpOf(doc);
  const pdfa = xmp ? /pdfaid:part(?:>|=")(\d)/.exec(xmp)?.[1] : undefined;
  return [
    ["PDF version", catalogVersion && catalogVersion > header ? `${catalogVersion} (header says ${header})` : header],
    ["Encrypted", encrypted ? "Yes" : "No"],
    ["Tagged (accessible structure)", tagged ? "Yes" : "No"],
    ["Fast web view (linearized)", linearized ? "Yes" : "No"],
    ["PDF/A", pdfa ? `PDF/A-${pdfa} declared` : "Not declared"],
  ];
}

export const version: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc, encrypted } = await loadForInspection(input);
  return { files: [], report: [{ title: input.name, rows: [...versionRows(input, doc, encrypted), ["Pages", formatNumber(doc.getPageCount())]] }] };
};

interface FontInfo {
  name: string;
  type: string;
  embedded: string;
  subset: boolean;
}

const STANDARD_14 = /^(Times|Helvetica|Courier|Symbol|ZapfDingbats)/;

function fontsOf(ctx: PDFContext): FontInfo[] {
  const out: FontInfo[] = [];
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFDict) || nameOf(obj.get(PDFName.of("Type"))) !== "Font") continue;
    const subtype = nameOf(obj.get(PDFName.of("Subtype"))) ?? "?";
    if (subtype === "CIDFontType0" || subtype === "CIDFontType2") continue; // reported via their Type0 parent
    const base = nameOf(obj.get(PDFName.of("BaseFont"))) ?? (subtype === "Type3" ? "(Type 3 glyphs)" : "(unnamed)");
    let descriptor = lookup(ctx, obj.get(PDFName.of("FontDescriptor")));
    if (subtype === "Type0") {
      const kids = lookup(ctx, obj.get(PDFName.of("DescendantFonts")));
      const kid = kids instanceof PDFArray ? lookup(ctx, kids.get(0)) : undefined;
      if (kid instanceof PDFDict) descriptor = lookup(ctx, kid.get(PDFName.of("FontDescriptor")));
    }
    const isEmbedded =
      subtype === "Type3" ||
      (descriptor instanceof PDFDict && ["FontFile", "FontFile2", "FontFile3"].some((k) => descriptor.has(PDFName.of(k))));
    const subset = /^[A-Z]{6}\+/.test(base);
    out.push({
      name: base.replace(/^[A-Z]{6}\+/, ""),
      type: subtype,
      embedded: isEmbedded ? (subset ? "Embedded subset" : "Embedded") : STANDARD_14.test(base) ? "Standard font (viewer supplies it)" : "Not embedded",
      subset,
    });
  }
  return out;
}

export const fonts: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc } = await loadForInspection(input);
  const list = fontsOf(doc.context);
  const missing = list.filter((f) => f.embedded === "Not embedded").length;
  return {
    files: [],
    report: [
      { title: `${list.length} font${list.length === 1 ? "" : "s"}`, table: { columns: ["Font", "Type", "Embedding"], rows: list.map((f) => [f.name, f.type, f.embedded]) } },
    ],
    notice: missing
      ? `${missing} font${missing === 1 ? " is" : "s are"} not embedded; other computers may substitute a different font.`
      : list.length
        ? undefined
        : "No fonts found. The pages may be scanned images.",
  };
};

function annotationCounts(doc: PDFDocument): Map<string, number> {
  const counts = new Map<string, number>();
  for (const page of doc.getPages()) {
    const annots = lookup(doc.context, page.node.get(PDFName.of("Annots")));
    if (!(annots instanceof PDFArray)) continue;
    for (const a of annots.asArray()) {
      const d = lookup(doc.context, a);
      if (d instanceof PDFDict) {
        const t = nameOf(d.get(PDFName.of("Subtype"))) ?? "Unknown";
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
  }
  return counts;
}

export const colorSpaces: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc } = await loadForInspection(input);
  const images = findImages(doc.context).filter((i) => !i.isMask);
  const byCs = new Map<string, number>();
  for (const img of images) byCs.set(img.colorSpace, (byCs.get(img.colorSpace) ?? 0) + 1);
  const annots = annotationCounts(doc);
  return {
    files: [],
    report: [
      { title: "Image colour spaces", rows: byCs.size ? [...byCs].map(([k, v]) => [k, `${v} image${v === 1 ? "" : "s"}`]) : [["Images", "None"]] },
      { title: "Annotations", rows: annots.size ? [...annots].map(([k, v]) => [k, String(v)]) : [["Annotations", "None"]] },
    ],
    notice: [...byCs.keys()].some((k) => k.includes("CMYK") || k === "ICCBased (4)") ? "This PDF contains CMYK images, which are typically meant for print." : undefined,
  };
};

export const structure: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc, encrypted } = await loadForInspection(input);
  const images = findImages(doc.context).filter((i) => !i.isMask);
  const annots = [...annotationCounts(doc).values()].reduce((a, b) => a + b, 0);
  return {
    files: [],
    report: [
      { title: "File", rows: [["Name", input.name], ["Size", formatBytes(input.bytes.length)], ...versionRows(input, doc, encrypted)] },
      {
        title: "Contents",
        rows: [
          ["Pages", formatNumber(doc.getPageCount())],
          ["Fonts", formatNumber(fontsOf(doc.context).length)],
          ["Images", formatNumber(images.length)],
          ["Annotations", formatNumber(annots)],
          ["Form fields", formatNumber(countFormFields(doc))],
          ["Attachments", formatNumber(attachmentsOf(doc).length)],
          ["Bookmarks", doc.catalog.has(PDFName.of("Outlines")) ? "Yes" : "No"],
          ["JavaScript", hasJavaScript(doc.context) ? "Yes (not run here)" : "No"],
        ],
      },
      { title: "Document information", rows: infoRows(doc) },
    ],
  };
};

export const sizeAnalyzer: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc } = await loadForInspection(input);
  const ctx = doc.context;
  const fontFiles = new Set<string>();
  const contents = new Set<string>();
  for (const [, obj] of ctx.enumerateIndirectObjects()) {
    if (obj instanceof PDFDict && nameOf(obj.get(PDFName.of("Type"))) === "FontDescriptor") {
      for (const k of ["FontFile", "FontFile2", "FontFile3"]) {
        const r = obj.get(PDFName.of(k));
        if (r instanceof PDFRef) fontFiles.add(r.toString());
      }
    }
  }
  for (const page of doc.getPages()) {
    const c = page.node.get(PDFName.of("Contents"));
    const refs = c instanceof PDFRef ? [c] : c instanceof PDFArray ? c.asArray() : [];
    for (const r of refs) if (r instanceof PDFRef) contents.add(r.toString());
  }
  const totals = { Images: 0, Fonts: 0, "Page content": 0, Attachments: 0, Metadata: 0, Other: 0 };
  for (const [ref, obj] of ctx.enumerateIndirectObjects()) {
    if (!(obj instanceof PDFRawStream)) continue;
    const size = obj.contents.length;
    const type = nameOf(obj.dict.get(PDFName.of("Type")));
    const subtype = nameOf(obj.dict.get(PDFName.of("Subtype")));
    const key = ref.toString();
    if (subtype === "Image") totals.Images += size;
    else if (fontFiles.has(key)) totals.Fonts += size;
    else if (contents.has(key)) totals["Page content"] += size;
    else if (type === "EmbeddedFile") totals.Attachments += size;
    else if (type === "Metadata") totals.Metadata += size;
    else totals.Other += size;
  }
  const streams = Object.values(totals).reduce((a, b) => a + b, 0);
  const pct = (n: number) => `${formatNumber((n / input.bytes.length) * 100, 1)}%`;
  const biggest = findImages(ctx)
    .filter((i) => !i.isMask)
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10);
  return {
    files: [],
    report: [
      {
        title: `Where the ${formatBytes(input.bytes.length)} goes`,
        rows: [
          ...Object.entries(totals).map(([k, v]) => [k, `${formatBytes(v)} · ${pct(v)}`] as [string, string]),
          ["Structure and text objects", `${formatBytes(Math.max(0, input.bytes.length - streams))} · ${pct(Math.max(0, input.bytes.length - streams))}`],
        ],
      },
      {
        title: "Largest images",
        table: {
          columns: ["Size", "Pixels", "Encoding", "Colour"],
          rows: biggest.map((i) => [formatBytes(i.bytes), `${i.width} × ${i.height}`, i.filters.join(", ") || "None", i.colorSpace]),
        },
      },
    ],
    notice: totals.Images > input.bytes.length * 0.5 ? "Images make up most of this file; Compress PDF can usually shrink it a lot." : undefined,
  };
};

function decodeStream(ctx: PDFContext, s: PDFRawStream): Uint8Array | null {
  const f = filtersOf(ctx, s.dict);
  if (!f.length) return s.contents;
  if (f.length === 1 && f[0] === "FlateDecode") {
    try {
      return unzlibSync(s.contents);
    } catch {
      return null;
    }
  }
  return null;
}

const decodeText = (o: PDFObject | undefined) => (o instanceof PDFString || o instanceof PDFHexString ? o.decodeText() : undefined);

interface Attachment {
  name: string;
  stream: PDFRawStream;
  description?: string;
}

function attachmentsOf(doc: PDFDocument): Attachment[] {
  const ctx = doc.context;
  const out: Attachment[] = [];
  const seen = new Set<PDFRawStream>();
  const fromSpec = (spec: PDFObject | undefined, fallback: string) => {
    const fs = lookup(ctx, spec);
    if (!(fs instanceof PDFDict)) return;
    const ef = lookup(ctx, fs.get(PDFName.of("EF")));
    if (!(ef instanceof PDFDict)) return;
    const stream = lookup(ctx, ef.get(PDFName.of("UF")) ?? ef.get(PDFName.of("F")));
    if (!(stream instanceof PDFRawStream) || seen.has(stream)) return;
    seen.add(stream);
    const name = decodeText(lookup(ctx, fs.get(PDFName.of("UF")))) ?? decodeText(lookup(ctx, fs.get(PDFName.of("F")))) ?? fallback;
    out.push({ name, stream, description: decodeText(lookup(ctx, fs.get(PDFName.of("Desc")))) });
  };
  const walk = (node: PDFObject | undefined, depth = 0) => {
    const n = lookup(ctx, node);
    if (!(n instanceof PDFDict) || depth > 20) return;
    const names = lookup(ctx, n.get(PDFName.of("Names")));
    if (names instanceof PDFArray) {
      for (let i = 0; i + 1 < names.size(); i += 2) fromSpec(names.get(i + 1), decodeText(lookup(ctx, names.get(i))) ?? `attachment-${i / 2 + 1}`);
    }
    const kids = lookup(ctx, n.get(PDFName.of("Kids")));
    if (kids instanceof PDFArray) for (const k of kids.asArray()) walk(k, depth + 1);
  };
  const namesDict = lookup(ctx, doc.catalog.get(PDFName.of("Names")));
  if (namesDict instanceof PDFDict) walk(namesDict.get(PDFName.of("EmbeddedFiles")));
  for (const page of doc.getPages()) {
    const annots = lookup(ctx, page.node.get(PDFName.of("Annots")));
    if (!(annots instanceof PDFArray)) continue;
    for (const a of annots.asArray()) {
      const d = lookup(ctx, a);
      if (d instanceof PDFDict && nameOf(d.get(PDFName.of("Subtype"))) === "FileAttachment") fromSpec(d.get(PDFName.of("FS")), `attachment-${out.length + 1}`);
    }
  }
  return out;
}

/** Keeps only the last path segment and characters that are safe in file names. */
export function safeFileName(name: string, fallback: string): string {
  const last = name.split(/[\\/]/).pop() ?? "";
  const clean = last.replace(/[\u0000-\u001f<>:"|?*]/g, "_").trim();
  return clean && clean !== "." && clean !== ".." ? clean : fallback;
}

export const attachments: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const { doc } = await loadForInspection(input);
  const list = attachmentsOf(doc);
  if (!list.length) return { files: [], notice: "This PDF has no embedded files." };
  const files: OutputFile[] = [];
  const rows: string[][] = [];
  for (const [i, a] of list.entries()) {
    const bytes = decodeStream(doc.context, a.stream);
    const name = safeFileName(a.name, `attachment-${i + 1}`);
    rows.push([name, bytes ? formatBytes(bytes.length) : "Unsupported encoding", a.description ?? "—"]);
    if (bytes) files.push({ name, bytes, mime: "application/octet-stream" });
  }
  return {
    files,
    report: [{ title: `${list.length} embedded file${list.length === 1 ? "" : "s"}`, table: { columns: ["Name", "Size", "Description"], rows } }],
    notice: "Attached files are saved as they are and never opened here. Only open them if you trust where the PDF came from.",
  };
};

export const extractImages: PdfOp<{ minSide: number }> = async (inputs, o, { progress }) => {
  const input = requireOne(inputs);
  const { doc } = await loadForInspection(input);
  const ctx = doc.context;
  const images = findImages(ctx).filter((i) => !i.isMask && Math.min(i.width, i.height) >= o.minSide);
  const files: OutputFile[] = [];
  let unsupported = 0;
  const base = baseName(input.name);
  const width = String(images.length).length;
  for (const [i, img] of images.entries()) {
    progress(i, images.length, `Image ${i + 1} of ${images.length}`);
    const n = String(i + 1).padStart(width, "0");
    const only = img.filters.length === 1 ? img.filters[0] : null;
    if (only === "DCTDecode") files.push({ name: `${base}-image${n}.jpg`, bytes: img.stream.contents, mime: "image/jpeg" });
    else if (only === "JPXDecode") files.push({ name: `${base}-image${n}.jp2`, bytes: img.stream.contents, mime: "image/jp2" });
    else {
      const raw = decodeRawImage(ctx, img);
      if (raw) files.push({ name: `${base}-image${n}.png`, bytes: encodePng(raw.pixels, raw.width, raw.height, raw.channels), mime: "image/png" });
      else unsupported++;
    }
  }
  if (!images.length) return { files: [], notice: "No images of that size were found. Scanned pages are sometimes stored as many small strips." };
  return {
    files,
    notice: unsupported ? `${unsupported} image${unsupported === 1 ? " uses" : "s use"} an encoding (such as CCITT fax or JBIG2) that can’t be exported yet.` : undefined,
  };
};

export const flatten: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const doc = await loadPdf(input);
  const form = doc.getForm();
  const count = form.getFields().length;
  if (!count) throw new ToolError("This PDF has no form fields to flatten.");
  try {
    form.flatten();
  } catch {
    throw new ToolError("Some form fields couldn’t be flattened because they have no visible appearance.");
  }
  return { files: [await savePdf(doc, outName(input, "flattened"))], notice: `Flattened ${count} field${count === 1 ? "" : "s"}.` };
};
