/// <reference lib="webworker" />
import { zipSync } from "fflate";
import { canvasToBytes, outName, type ProcessResult } from "./process";
import { drawSquareIcon, iconSizesForBase } from "./app-icons";
import { FAVICON_SIZES } from "./favicons";
import { paintTextOnImage, paintWatermark } from "./text-on-image";

type Req = {
  bytes: Uint8Array;
  name: string;
  op: string;
  options: Record<string, string | number | boolean>;
};

function targetMime(req: Req): string {
  const f = String(req.options.format ?? req.options.mime ?? "png").toLowerCase();
  if (f.includes("jpeg") || f === "jpg") return "image/jpeg";
  if (f.includes("webp")) return "image/webp";
  return "image/png";
}

function applyFilters(post: OffscreenCanvasRenderingContext2D, op: string, canvas: OffscreenCanvas, req: Req) {
  if (op === "blur" || op === "blur-image") {
    post.filter = `blur(${Number(req.options.radius ?? 4)}px)`;
    post.drawImage(canvas, 0, 0);
    post.filter = "none";
    return;
  }
  if (op === "hue") {
    post.filter = `hue-rotate(${Number(req.options.hue ?? 0)}deg)`;
    post.drawImage(canvas, 0, 0);
    post.filter = "none";
    return;
  }
  if (op === "sharpen") {
    const img = post.getImageData(0, 0, canvas.width, canvas.height);
    const d = img.data;
    const w = canvas.width;
    const h = canvas.height;
    const amount = Number(req.options.amount ?? 1);
    const kernel = [0, -amount, 0, -amount, 1 + 4 * amount, -amount, 0, -amount, 0];
    const copy = new Uint8ClampedArray(d);
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        for (let c = 0; c < 3; c++) {
          let sum = 0;
          let ki = 0;
          for (let ky = -1; ky <= 1; ky++) {
            for (let kx = -1; kx <= 1; kx++) {
              const i = ((y + ky) * w + (x + kx)) * 4 + c;
              sum += copy[i]! * kernel[ki]!;
              ki++;
            }
          }
          d[(y * w + x) * 4 + c] = Math.max(0, Math.min(255, sum));
        }
      }
    }
    post.putImageData(img, 0, 0);
    return;
  }
  const pixelOps = new Set(["grayscale", "invert", "sepia", "gamma", "pixelate"]);
  if (!pixelOps.has(op)) return;
  const img = post.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  if (op === "grayscale") {
    for (let i = 0; i < d.length; i += 4) {
      const g = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      d[i] = d[i + 1] = d[i + 2] = g;
    }
  } else if (op === "invert") {
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 - d[i];
      d[i + 1] = 255 - d[i + 1];
      d[i + 2] = 255 - d[i + 2];
    }
  } else if (op === "sepia") {
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i];
      const g = d[i + 1];
      const b = d[i + 2];
      d[i] = Math.min(255, 0.393 * r + 0.769 * g + 0.189 * b);
      d[i + 1] = Math.min(255, 0.349 * r + 0.686 * g + 0.168 * b);
      d[i + 2] = Math.min(255, 0.272 * r + 0.534 * g + 0.131 * b);
    }
  } else if (op === "gamma") {
    const g = Number(req.options.gamma ?? 1);
    for (let i = 0; i < d.length; i += 4) {
      d[i] = 255 * (d[i] / 255) ** (1 / g);
      d[i + 1] = 255 * (d[i + 1] / 255) ** (1 / g);
      d[i + 2] = 255 * (d[i + 2] / 255) ** (1 / g);
    }
  } else if (op === "pixelate") {
    const block = Number(req.options.block ?? 8);
    for (let y = 0; y < canvas.height; y += block) {
      for (let x = 0; x < canvas.width; x += block) {
        const i = (y * canvas.width + x) * 4;
        const r = d[i];
        const g = d[i + 1];
        const b = d[i + 2];
        for (let yy = y; yy < Math.min(y + block, canvas.height); yy++) {
          for (let xx = x; xx < Math.min(x + block, canvas.width); xx++) {
            const j = (yy * canvas.width + xx) * 4;
            d[j] = r;
            d[j + 1] = g;
            d[j + 2] = b;
          }
        }
      }
    }
  }
  post.putImageData(img, 0, 0);
}

async function process(req: Req): Promise<ProcessResult> {
  if (req.op === "placeholder") {
    const w = Number(req.options.w ?? 800);
    const h = Number(req.options.h ?? 600);
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = "#e5e7eb";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#6b7280";
    ctx.font = "24px sans-serif";
    ctx.fillText(`${w}×${h}`, w / 2 - 40, h / 2);
    const bytes = await canvasToBytes(canvas, "image/png", 0.92);
    return { bytes, mime: "image/png", width: w, height: h, name: "placeholder.png" };
  }

  if (req.op === "favicon-pack") {
    const bitmap = await createImageBitmap(new Blob([req.bytes as Uint8Array<ArrayBuffer>]));
    try {
      const files: Record<string, Uint8Array> = {};
      const maxSize = Math.max(...FAVICON_SIZES);
      const master = drawSquareIcon(bitmap, maxSize);
      for (const size of FAVICON_SIZES) {
        const scaled = new OffscreenCanvas(size, size);
        scaled.getContext("2d")!.drawImage(master, 0, 0, size, size);
        const bytes = await canvasToBytes(scaled, "image/png", 0.92);
        files[`favicon-${size}x${size}.png`] = bytes;
        if (size === 32) files["favicon.ico"] = bytes;
      }
      const zip = zipSync(files, { level: 6 });
      const base = req.name.replace(/\.[^.]+$/, "") || "favicon";
      return { bytes: zip, mime: "application/zip", width: maxSize, height: maxSize, name: `${base}-pack.zip` };
    } finally {
      bitmap.close();
    }
  }

  if (req.op === "app-icons") {
    const baseSize = Number(req.options.baseSize ?? req.options.maxSide ?? 1024);
    const bitmap = await createImageBitmap(new Blob([req.bytes as Uint8Array<ArrayBuffer>]));
    try {
      const sizes = iconSizesForBase(baseSize);
      const files: Record<string, Uint8Array> = {};
      const maxSize = Math.max(...sizes);
      const master = drawSquareIcon(bitmap, maxSize);
      for (const size of sizes) {
        const canvas =
          size === maxSize
            ? master
            : (() => {
                const scaled = new OffscreenCanvas(size, size);
                scaled.getContext("2d")!.drawImage(master, 0, 0, size, size);
                return scaled;
              })();
        const bytes = await canvasToBytes(canvas, "image/png", 0.92);
        files[`icon-${size}x${size}.png`] = bytes;
        files[`ios/AppIcon-${size}x${size}.png`] = bytes;
      }
      const zip = zipSync(files, { level: 6 });
      const base = req.name.replace(/\.[^.]+$/, "") || "app-icon";
      return { bytes: zip, mime: "application/zip", width: master.width, height: master.height, name: `${base}-icons.zip` };
    } finally {
      bitmap.close();
    }
  }

  if (req.op === "dimensions") {
    const bitmap = await createImageBitmap(new Blob([req.bytes as Uint8Array<ArrayBuffer>]));
    const text = `${bitmap.width} × ${bitmap.height} px`;
    bitmap.close();
    return { bytes: new TextEncoder().encode(text), mime: "text/plain", width: 0, height: 0, name: "dimensions.txt" };
  }

  const bitmap = await createImageBitmap(new Blob([req.bytes as Uint8Array<ArrayBuffer>]));
  try {
    let w = bitmap.width;
    let h = bitmap.height;
    const inset = Number(req.options.cropPct ?? 0);
    if (req.op === "crop" && inset > 0) {
      const dx = Math.round((inset / 100) * w);
      const dy = Math.round((inset / 100) * h);
      w = Math.max(1, w - 2 * dx);
      h = Math.max(1, h - 2 * dy);
    }
    const maxSide = Number(req.options.maxSide ?? 0);
    if (maxSide > 0 && (req.op === "resize" || req.op === "compress" || req.op === "convert")) {
      const s = maxSide / Math.max(bitmap.width, bitmap.height);
      w = Math.max(1, Math.round(bitmap.width * s));
      h = Math.max(1, Math.round(bitmap.height * s));
    }
    const rotate = req.op === "rotate" ? Number(req.options.angle ?? 90) : 0;
    let canvas = new OffscreenCanvas(rotate % 180 === 0 ? w : h, rotate % 180 === 0 ? h : w);
    const ctx = canvas.getContext("2d")!;
    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.rotate((rotate * Math.PI) / 180);
    if (req.options.flipH) ctx.scale(-1, 1);
    if (req.options.flipV) ctx.scale(1, -1);
    if (req.op === "crop" && inset > 0) {
      const dx = (inset / 100) * bitmap.width;
      const dy = (inset / 100) * bitmap.height;
      ctx.drawImage(bitmap, dx, dy, bitmap.width - 2 * dx, bitmap.height - 2 * dy, -w / 2, -h / 2, w, h);
    } else ctx.drawImage(bitmap, -w / 2, -h / 2, w, h);

  const post = canvas.getContext("2d")!;
    applyFilters(post, req.op, canvas, req);

    if (req.op === "watermark") {
      paintWatermark(post, canvas.width, canvas.height, String(req.options.text ?? "DRAFT"));
    } else if (req.op === "overlay-text") {
      paintTextOnImage(post, canvas.width, canvas.height, req.options);
    }

    if (req.op === "caption") {
      const cap = String(req.options.caption ?? "");
      const bar = 48;
      const next = new OffscreenCanvas(canvas.width, canvas.height + bar);
      const nctx = next.getContext("2d")!;
      const top = req.options.pos === "top";
      if (top) {
        nctx.fillStyle = "#111";
        nctx.fillRect(0, 0, canvas.width, bar);
        nctx.drawImage(canvas, 0, bar);
      } else {
        nctx.drawImage(canvas, 0, 0);
        nctx.fillStyle = "#111";
        nctx.fillRect(0, canvas.height, canvas.width, bar);
      }
      nctx.fillStyle = "#fff";
      nctx.font = "16px sans-serif";
      nctx.fillText(cap, 12, top ? 30 : canvas.height + 30);
      canvas = next;
    }

    if (req.op === "round") {
      const r = Number(req.options.radius ?? 16);
      const masked = new OffscreenCanvas(canvas.width, canvas.height);
      const mctx = masked.getContext("2d")!;
      mctx.beginPath();
      mctx.roundRect(0, 0, canvas.width, canvas.height, r);
      mctx.clip();
      mctx.drawImage(canvas, 0, 0);
      canvas = masked;
    }

    if (req.op === "vignette") {
      const strength = Number(req.options.strength ?? 0.5);
      const vctx = canvas.getContext("2d")!;
      const cx = canvas.width / 2;
      const cy = canvas.height / 2;
      const r = Math.max(canvas.width, canvas.height) / 2;
      const g = vctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
      g.addColorStop(0, "rgba(0,0,0,0)");
      g.addColorStop(1, `rgba(0,0,0,${strength})`);
      vctx.fillStyle = g;
      vctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    if (req.options.circle) {
      const side = Math.min(canvas.width, canvas.height);
      const masked = new OffscreenCanvas(side, side);
      const mctx = masked.getContext("2d")!;
      mctx.beginPath();
      mctx.arc(side / 2, side / 2, side / 2, 0, Math.PI * 2);
      mctx.clip();
      mctx.drawImage(canvas, (canvas.width - side) / 2, (canvas.height - side) / 2, side, side, 0, 0, side, side);
      canvas = masked;
    }

    if (req.op === "border") {
      const b = Number(req.options.border ?? 8);
      const bordered = new OffscreenCanvas(canvas.width + 2 * b, canvas.height + 2 * b);
      const bctx = bordered.getContext("2d")!;
      bctx.fillStyle = "#fff";
      bctx.fillRect(0, 0, bordered.width, bordered.height);
      bctx.drawImage(canvas, b, b);
      canvas = bordered;
    }

    if (req.op === "to-base64") {
      const bytes = await canvasToBytes(canvas, "image/png", 0.92);
      const b64 = btoa(String.fromCharCode(...bytes));
      return { bytes: new TextEncoder().encode(b64), mime: "text/plain", width: canvas.width, height: canvas.height, name: "base64.txt" };
    }

    const mime = targetMime(req);
    const quality = Number(req.options.quality ?? (req.op === "compress" ? 0.75 : 0.92));
    const bytes = await canvasToBytes(canvas, mime, quality);
    const ext = mime === "image/jpeg" ? "jpg" : mime === "image/webp" ? "webp" : "png";
    return { bytes, mime, width: canvas.width, height: canvas.height, name: outName(req.name, ext) };
  } finally {
    bitmap.close();
  }
}

self.onmessage = async (e: MessageEvent<Req>) => {
  try {
    const result = await process(e.data);
    (self as DedicatedWorkerGlobalScope).postMessage({ type: "done", result }, [result.bytes.buffer]);
  } catch (err) {
    (self as DedicatedWorkerGlobalScope).postMessage({ type: "error", message: err instanceof Error ? err.message : String(err) });
  }
};