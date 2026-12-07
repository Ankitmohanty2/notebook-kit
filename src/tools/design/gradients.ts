import { parseHex, rgbaToHex } from "./colors";

export type GradientType = "linear" | "radial" | "conic";

export interface GradientStop {
  id: string;
  color: string;
  position: number;
}

export interface GradientModel {
  type: GradientType;
  angle: number;
  stops: GradientStop[];
}

export function normalizeHex(input: string): string {
  try {
    return rgbaToHex(parseHex(input));
  } catch {
    return "#000000";
  }
}

export function sortedStops(stops: GradientStop[]): GradientStop[] {
  return [...stops].sort((a, b) => a.position - b.position);
}

function stopsList(stops: GradientStop[]): string {
  return sortedStops(stops)
    .map((s) => `${normalizeHex(s.color)} ${clampPct(s.position)}%`)
    .join(", ");
}

function clampPct(n: number) {
  return Math.max(0, Math.min(100, Math.round(n)));
}

export function gradientLayer(model: GradientModel): string {
  const list = stopsList(model.stops);
  switch (model.type) {
    case "linear":
      return `linear-gradient(${Math.round(model.angle)}deg, ${list})`;
    case "radial":
      return `radial-gradient(circle at center, ${list})`;
    case "conic":
      return `conic-gradient(from ${Math.round(model.angle)}deg at center, ${list})`;
  }
}

export function gradientBackgroundCss(model: GradientModel): string {
  return gradientLayer(model);
}

export function gradientDeclaration(model: GradientModel): string {
  return `background: ${gradientLayer(model)};`;
}

export const DEFAULT_GRADIENT: GradientModel = {
  type: "linear",
  angle: 135,
  stops: [
    { id: "a", color: "#1e1b4b", position: 0 },
    { id: "b", color: "#7c3aed", position: 55 },
    { id: "c", color: "#f472b6", position: 100 },
  ],
};

export const GRADIENT_PRESETS: { name: string; model: GradientModel }[] = [
  { name: "Dusk", model: { ...DEFAULT_GRADIENT, stops: DEFAULT_GRADIENT.stops.map((s) => ({ ...s })) } },
  {
    name: "Ocean",
    model: {
      type: "linear",
      angle: 160,
      stops: [
        { id: "1", color: "#0c4a6e", position: 0 },
        { id: "2", color: "#06b6d4", position: 50 },
        { id: "3", color: "#a5f3fc", position: 100 },
      ],
    },
  },
  {
    name: "Ember",
    model: {
      type: "linear",
      angle: 45,
      stops: [
        { id: "1", color: "#450a0a", position: 0 },
        { id: "2", color: "#ea580c", position: 50 },
        { id: "3", color: "#fde047", position: 100 },
      ],
    },
  },
  {
    name: "Mint",
    model: {
      type: "linear",
      angle: 120,
      stops: [
        { id: "1", color: "#064e3b", position: 0 },
        { id: "2", color: "#10b981", position: 60 },
        { id: "3", color: "#d1fae5", position: 100 },
      ],
    },
  },
  {
    name: "Slate",
    model: {
      type: "linear",
      angle: 180,
      stops: [
        { id: "1", color: "#0f172a", position: 0 },
        { id: "2", color: "#475569", position: 50 },
        { id: "3", color: "#94a3b8", position: 100 },
      ],
    },
  },
  {
    name: "Aurora",
    model: {
      type: "linear",
      angle: 135,
      stops: [
        { id: "1", color: "#312e81", position: 0 },
        { id: "2", color: "#6366f1", position: 35 },
        { id: "3", color: "#22d3ee", position: 70 },
        { id: "4", color: "#4ade80", position: 100 },
      ],
    },
  },
];

export function cloneModel(model: GradientModel): GradientModel {
  return {
    type: model.type,
    angle: model.angle,
    stops: model.stops.map((s) => ({ ...s, id: s.id || newStopId() })),
  };
}

let stopSeq = 0;
export function newStopId() {
  stopSeq += 1;
  return `stop-${stopSeq}`;
}

export function randomModel(): GradientModel {
  const type: GradientType = (["linear", "radial", "conic"] as const)[Math.floor(Math.random() * 3)]!;
  const count = 2 + Math.floor(Math.random() * 3);
  const stops: GradientStop[] = [];
  const positions = Array.from({ length: count }, (_, i) => Math.round((i / (count - 1)) * 100));
  for (let i = 0; i < count; i++) {
    const n = Math.floor(Math.random() * 0xffffff);
    stops.push({ id: newStopId(), color: `#${n.toString(16).padStart(6, "0")}`, position: positions[i]! });
  }
  return { type, angle: Math.floor(Math.random() * 360), stops };
}

/** Canvas linear gradient angles aligned with CSS `linear-gradient(Ndeg, ...)`. */
export function linearGradientEndpoints(width: number, height: number, angleDeg: number) {
  const angle = ((angleDeg - 90) * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const length = Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * height;
  const half = length / 2;
  return {
    x0: cx - Math.cos(angle) * half,
    y0: cy - Math.sin(angle) * half,
    x1: cx + Math.cos(angle) * half,
    y1: cy + Math.sin(angle) * half,
  };
}

export function paintGradientOnCanvas(ctx: CanvasRenderingContext2D, model: GradientModel, width: number, height: number) {
  const list = sortedStops(model.stops);
  let grd: CanvasGradient;
  if (model.type === "linear") {
    const { x0, y0, x1, y1 } = linearGradientEndpoints(width, height, model.angle);
    grd = ctx.createLinearGradient(x0, y0, x1, y1);
  } else if (model.type === "radial") {
    const r = Math.max(width, height) / 2;
    grd = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, r);
  } else {
    grd = ctx.createConicGradient((model.angle * Math.PI) / 180, width / 2, height / 2);
  }
  for (const s of list) {
    grd.addColorStop(s.position / 100, normalizeHex(s.color));
  }
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, width, height);
}

export async function gradientToPngBlob(model: GradientModel, width: number, height: number): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.min(8192, Math.round(width)));
  canvas.height = Math.max(1, Math.min(8192, Math.round(height)));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported.");
  paintGradientOnCanvas(ctx, model, canvas.width, canvas.height);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("PNG export failed."))), "image/png");
  });
}

export function addStop(model: GradientModel): GradientModel {
  const sorted = sortedStops(model.stops);
  let bestGap = 0;
  let insertAt = 50;
  for (let i = 0; i < sorted.length - 1; i++) {
    const gap = sorted[i + 1]!.position - sorted[i]!.position;
    if (gap > bestGap) {
      bestGap = gap;
      insertAt = sorted[i]!.position + gap / 2;
    }
  }
  const right = [...sorted].reverse().find((s) => s.position >= insertAt) ?? sorted[sorted.length - 1]!;
  return {
    ...model,
    stops: [...model.stops, { id: newStopId(), color: right.color, position: Math.round(insertAt) }],
  };
}