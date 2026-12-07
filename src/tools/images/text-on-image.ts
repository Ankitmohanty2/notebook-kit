export type TextPosition =
  | "top-left"
  | "top"
  | "top-right"
  | "center-left"
  | "center"
  | "center-right"
  | "bottom-left"
  | "bottom"
  | "bottom-right";

export interface TextOnImageOptions {
  text: string;
  fontSize: number;
  fontFamily: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  position: TextPosition;
  padding: number;
  bold: boolean;
}

export function textOnImageOptions(raw: Record<string, string | number | boolean>): TextOnImageOptions {
  return {
    text: String(raw.text ?? "Hello"),
    fontSize: Number(raw.fontSize ?? 48),
    fontFamily: String(raw.fontFamily ?? "system-ui, sans-serif"),
    fill: String(raw.fill ?? "#ffffff"),
    stroke: String(raw.stroke ?? "#000000"),
    strokeWidth: Number(raw.strokeWidth ?? 4),
    opacity: Number(raw.opacity ?? 1),
    position: String(raw.position ?? "bottom") as TextPosition,
    padding: Number(raw.padding ?? 24),
    bold: Boolean(raw.bold ?? true),
  };
}

function anchor(position: TextPosition): { align: CanvasTextAlign; baseline: CanvasTextBaseline } {
  const row = position.split("-")[0];
  const col = position.includes("-") ? position.split("-")[1]! : "center";
  const align: CanvasTextAlign = col === "left" ? "left" : col === "right" ? "right" : "center";
  const baseline: CanvasTextBaseline = row === "top" ? "top" : row === "bottom" ? "bottom" : "middle";
  return { align, baseline };
}

function coords(
  position: TextPosition,
  width: number,
  height: number,
  padding: number,
): { x: number; y: number; align: CanvasTextAlign; baseline: CanvasTextBaseline } {
  const { align, baseline } = anchor(position);
  let x = width / 2;
  let y = height / 2;
  if (position.startsWith("top")) y = padding;
  else if (position.startsWith("bottom")) y = height - padding;
  if (position.endsWith("left")) x = padding;
  else if (position.endsWith("right")) x = width - padding;
  return { x, y, align, baseline };
}

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

/** Draw readable outlined text on an image canvas (identity transform). */
export function paintTextOnImage(ctx: Ctx, width: number, height: number, raw: Record<string, string | number | boolean>) {
  const o = textOnImageOptions(raw);
  if (!o.text.trim()) return;

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = o.opacity;
  const weight = o.bold ? "bold" : "normal";
  ctx.font = `${weight} ${o.fontSize}px ${o.fontFamily}`;
  const { x, y, align, baseline } = coords(o.position, width, height, o.padding);
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineJoin = "round";
  ctx.miterLimit = 2;
  ctx.strokeStyle = o.stroke;
  ctx.lineWidth = o.strokeWidth;
  ctx.fillStyle = o.fill;
  if (o.strokeWidth > 0) ctx.strokeText(o.text, x, y);
  ctx.fillText(o.text, x, y);
  ctx.restore();
}

export function paintWatermark(ctx: Ctx, width: number, height: number, text: string) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 0.35;
  ctx.font = "bold 48px sans-serif";
  ctx.fillStyle = "#fff";
  ctx.strokeStyle = "#000";
  ctx.lineWidth = 2;
  ctx.translate(width / 2, height / 2);
  ctx.rotate(-0.4);
  const w = ctx.measureText(text).width;
  ctx.strokeText(text, -w / 2, 0);
  ctx.fillText(text, -w / 2, 0);
  ctx.restore();
}