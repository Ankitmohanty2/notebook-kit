import { PDFName, PDFNumber, PDFRawStream } from "pdf-lib";
import { formatBytes } from "@/lib/utils";
import { ToolError } from "../types";
import { loadPdf, outName, PDF_MIME, requireOne, type EncodedImage, type PdfOp } from "./common";
import { decodeRawImage, findImages, type PdfImage } from "./image-data";
import { stripMetadata } from "./inspect";

export const COMPRESS_LEVELS: Record<string, { label: string; quality: number; maxSide: number }> = {
  light: { label: "Light", quality: 0.85, maxSide: 3000 },
  balanced: { label: "Balanced", quality: 0.72, maxSide: 2000 },
  strong: { label: "Strong", quality: 0.55, maxSide: 1400 },
};

/** Images smaller than this aren't worth re-encoding. */
const MIN_IMAGE_BYTES = 8 * 1024;

function isRecompressible(img: PdfImage): boolean {
  if (img.isMask || img.bytes < MIN_IMAGE_BYTES) return false;
  const d = img.stream.dict;
  // Colour-key masks and decode arrays don't survive lossy re-encoding.
  if (d.get(PDFName.of("Mask")) || d.get(PDFName.of("Decode"))) return false;
  return true;
}

export const compress: PdfOp<{ level: string; removeMetadata: boolean }> = async (inputs, o, { progress, codec }) => {
  const input = requireOne(inputs);
  const level = COMPRESS_LEVELS[o.level];
  if (!level) throw new ToolError("Choose a compression level.");
  const doc = await loadPdf(input);
  const ctx = doc.context;

  const images = findImages(ctx).filter(isRecompressible);
  let replaced = 0;
  let skipped = 0;
  for (const [i, img] of images.entries()) {
    progress(i, images.length + 1, `Image ${i + 1} of ${images.length}`);
    if (!codec) break;
    let encoded: EncodedImage | null = null;
    try {
      if (img.filters.length === 1 && img.filters[0] === "DCTDecode") {
        if (img.colorSpace.includes("CMYK") || img.colorSpace === "ICCBased (4)") {
          skipped++;
          continue;
        }
        encoded = await codec.recompressJpeg(img.stream.contents, level.maxSide, level.quality);
      } else {
        const raw = decodeRawImage(ctx, img);
        if (!raw) {
          skipped++;
          continue;
        }
        encoded = await codec.encodeRaw(raw.pixels, raw.width, raw.height, raw.channels, level.maxSide, level.quality);
      }
    } catch {
      encoded = null;
    }
    // Only swap when it is a real saving.
    if (!encoded || encoded.bytes.length >= img.bytes * 0.9) continue;
    const dict = img.stream.dict.clone(ctx);
    for (const key of ["Filter", "DecodeParms", "Length", "ColorSpace", "BitsPerComponent", "Width", "Height"]) dict.delete(PDFName.of(key));
    dict.set(PDFName.of("Filter"), PDFName.of("DCTDecode"));
    dict.set(PDFName.of("ColorSpace"), PDFName.of(encoded.gray ? "DeviceGray" : "DeviceRGB"));
    dict.set(PDFName.of("BitsPerComponent"), PDFNumber.of(8));
    dict.set(PDFName.of("Width"), PDFNumber.of(encoded.width));
    dict.set(PDFName.of("Height"), PDFNumber.of(encoded.height));
    ctx.assign(img.ref, PDFRawStream.of(dict, encoded.bytes));
    replaced++;
  }

  if (o.removeMetadata) stripMetadata(doc);
  progress(images.length, images.length + 1, "Saving");
  const bytes = await doc.save({ useObjectStreams: true });
  const pages = doc.getPageCount();

  const imageNote = images.length
    ? `Re-encoded ${replaced} of ${images.length} large image${images.length === 1 ? "" : "s"}${skipped ? ` (${skipped} use an encoding that is kept as-is)` : ""}.`
    : "This PDF has no large images, so only its structure could be compacted.";

  if (bytes.length >= input.bytes.length) {
    return {
      files: [{ name: input.name, bytes: input.bytes, mime: PDF_MIME, pages }],
      notice: `${imageNote} The result wasn’t smaller than the original (${formatBytes(input.bytes.length)}), so the original is offered unchanged. Try a stronger level, or the file is already well compressed.`,
    };
  }
  return { files: [{ name: outName(input, "compressed"), bytes, mime: PDF_MIME, pages }], notice: imageNote };
};
