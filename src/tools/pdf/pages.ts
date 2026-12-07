import { degrees } from "pdf-lib";
import { baseName } from "@/lib/utils";
import { ToolError } from "../types";
import { copyToNew, createPdf, loadPdf, outName, requireOne, rotationOf, savePdf, type OutputFile, type PdfOp } from "./common";
import { chunkPages, describeGroup, parsePageList, parsePageSet, parseRangeGroups } from "./ranges";

export const merge: PdfOp = async (inputs, _o, { progress }) => {
  if (inputs.length < 2) throw new ToolError("Add at least two PDFs to merge.");
  const out = await createPdf();
  for (const [i, input] of inputs.entries()) {
    progress(i, inputs.length, `Adding ${input.name}`);
    const src = await loadPdf(input);
    const pages = await out.copyPages(src, src.getPageIndices());
    for (const p of pages) out.addPage(p);
  }
  progress(inputs.length, inputs.length, "Saving");
  return { files: [await savePdf(out, `${baseName(inputs[0].name)}-merged.pdf`)] };
};

export const split: PdfOp<{ mode: string; ranges: string; every: number }> = async (inputs, o, { progress }) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const count = src.getPageCount();
  const groups =
    o.mode === "each" ? chunkPages(count, 1) : o.mode === "every" ? chunkPages(count, o.every) : parseRangeGroups(o.ranges, count);
  if (groups.length < 2 && o.mode !== "ranges") throw new ToolError("This would produce a single file. Choose fewer pages per file.");
  const width = String(groups.length).length;
  const files: OutputFile[] = [];
  for (const [i, group] of groups.entries()) {
    progress(i, groups.length, `Writing ${describeGroup(group)}`);
    const doc = await copyToNew(src, group);
    files.push(await savePdf(doc, outName(input, `part${String(i + 1).padStart(width, "0")}`)));
  }
  return { files };
};

export const extract: PdfOp<{ pages: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const pages = parsePageList(o.pages, src.getPageCount());
  return { files: [await savePdf(await copyToNew(src, pages), outName(input, "extract"))] };
};

export const deletePages: PdfOp<{ pages: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const drop = new Set(parsePageSet(o.pages, src.getPageCount()));
  const keep = src.getPageIndices().filter((i) => !drop.has(i));
  if (!keep.length) throw new ToolError("That would remove every page. Leave at least one.");
  return {
    files: [await savePdf(await copyToNew(src, keep), outName(input, "trimmed"))],
    notice: `Removed ${drop.size} page${drop.size === 1 ? "" : "s"}; ${keep.length} left.`,
  };
};

export const oddEven: PdfOp<{ which: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const want = o.which === "even" ? 1 : 0;
  const pages = src.getPageIndices().filter((i) => i % 2 === want);
  if (!pages.length) throw new ToolError("This PDF has no even pages.");
  return { files: [await savePdf(await copyToNew(src, pages), outName(input, o.which === "even" ? "even" : "odd"))] };
};

export const reverse: PdfOp = async (inputs) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  return { files: [await savePdf(await copyToNew(src, src.getPageIndices().reverse()), outName(input, "reversed"))] };
};

export const rotate: PdfOp<{ angle: string; pages: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const doc = await loadPdf(input);
  const targets = o.pages.trim() ? parsePageSet(o.pages, doc.getPageCount()) : doc.getPageIndices();
  const by = Number(o.angle);
  for (const i of targets) {
    const page = doc.getPage(i);
    page.setRotation(degrees((rotationOf(page) + by + 360) % 360));
  }
  return {
    files: [await savePdf(doc, outName(input, "rotated"))],
    notice: `Rotated ${targets.length} page${targets.length === 1 ? "" : "s"}.`,
  };
};

export const duplicate: PdfOp<{ pages: string; copies: number; placement: string }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const dup = new Set(parsePageSet(o.pages, src.getPageCount()));
  const copies = Math.round(o.copies);
  if (!(copies >= 1 && copies <= 50)) throw new ToolError("Copies must be between 1 and 50.");
  const order: number[] = [];
  for (const i of src.getPageIndices()) {
    order.push(i);
    if (dup.has(i) && o.placement === "after") for (let c = 0; c < copies; c++) order.push(i);
  }
  if (o.placement === "end") for (let c = 0; c < copies; c++) order.push(...dup);
  return { files: [await savePdf(await copyToNew(src, order), outName(input, "duplicated"))] };
};

export const reorder: PdfOp<{ order: string; appendRest: boolean }> = async (inputs, o) => {
  const input = requireOne(inputs);
  const src = await loadPdf(input);
  const order = parsePageList(o.order, src.getPageCount());
  if (o.appendRest) {
    const used = new Set(order);
    order.push(...src.getPageIndices().filter((i) => !used.has(i)));
  }
  return { files: [await savePdf(await copyToNew(src, order), outName(input, "reordered"))] };
};

/** Interleaves a fronts PDF and a backs PDF: front 1, back 1, front 2, back 2… */
export const interleave: PdfOp<{ reverseBacks: boolean }> = async (inputs, o) => {
  if (inputs.length !== 2) throw new ToolError("Add exactly two PDFs: the fronts first, then the backs.");
  const [fronts, backs] = await Promise.all(inputs.map(loadPdf));
  const out = await createPdf();
  const f = await out.copyPages(fronts, fronts.getPageIndices());
  let b = await out.copyPages(backs, backs.getPageIndices());
  if (o.reverseBacks) b = b.reverse();
  for (let i = 0; i < Math.max(f.length, b.length); i++) {
    if (f[i]) out.addPage(f[i]);
    if (b[i]) out.addPage(b[i]);
  }
  const notice =
    f.length !== b.length ? `The files have different page counts (${f.length} and ${b.length}); leftover pages were added at the end.` : undefined;
  return { files: [await savePdf(out, outName(inputs[0], "interleaved"))], notice };
};
