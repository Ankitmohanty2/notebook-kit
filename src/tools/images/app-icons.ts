/** Common launcher / store icon sizes (px). */
export const APP_ICON_SIZES = [1024, 512, 192, 180, 167, 152, 144, 120, 96, 72, 48, 36, 32, 24, 16] as const;

export function iconSizesForBase(baseSize: number): number[] {
  const base = Math.max(16, Math.min(1024, Math.round(baseSize)));
  const list = APP_ICON_SIZES.filter((s) => s <= base);
  if (!list.length) return [base];
  if (list[list.length - 1]! < base && !list.includes(base as (typeof APP_ICON_SIZES)[number])) return [...list, base];
  return list;
}

/** Center-crop to square and scale to `size`. */
export function drawSquareIcon(bitmap: ImageBitmap, size: number): OffscreenCanvas {
  const canvas = new OffscreenCanvas(size, size);
  const ctx = canvas.getContext("2d")!;
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;
  ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  return canvas;
}

export function parseIconSizeFromName(name: string): number | null {
  const m = /(\d+)x\1|icon-(\d+)|-(\d+)x\d+/i.exec(name);
  if (!m) return null;
  const n = Number(m[1] ?? m[2] ?? m[3]);
  return Number.isFinite(n) ? n : null;
}