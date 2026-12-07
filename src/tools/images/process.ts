export interface ProcessResult {
  bytes: Uint8Array;
  mime: string;
  width: number;
  height: number;
  name: string;
}

export async function drawToCanvas(bitmap: ImageBitmap, w: number, h: number, rotate = 0, flipH = false, flipV = false) {
  const canvas = new OffscreenCanvas(w, h);
  const ctx = canvas.getContext("2d")!;
  ctx.translate(w / 2, h / 2);
  if (rotate) ctx.rotate((rotate * Math.PI) / 180);
  ctx.scale(flipH ? -1 : 1, flipV ? -1 : 1);
  ctx.drawImage(bitmap, -bitmap.width / 2, -bitmap.height / 2);
  return canvas;
}

export async function canvasToBytes(canvas: OffscreenCanvas, mime: string, quality: number): Promise<Uint8Array> {
  const blob = await canvas.convertToBlob({ type: mime, quality: mime === "image/png" ? undefined : quality });
  return new Uint8Array(await blob.arrayBuffer());
}

export function outName(input: string, ext: string) {
  const dot = input.lastIndexOf(".");
  const base = dot > 0 ? input.slice(0, dot) : input;
  return `${base}.${ext}`;
}