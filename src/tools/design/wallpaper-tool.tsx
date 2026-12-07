"use client";

import { Check, Copy, Download } from "lucide-react";
import { useMemo, useState } from "react";
import { Segmented, Slider } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { copyText, downloadBlob } from "@/lib/download";
import { BarButton, PaneBar, ToolFrame } from "../shared/frame";
import { RailSection } from "../shared/options";
import type { ToolComponent } from "../types";
import { cssNoise, gradientCss } from "./design";
import { normalizeHex } from "./gradients";

type Style = "linear" | "mesh" | "noise";

function wallpaperCss(style: Style, c1: string, c2: string, w: number, h: number): string {
  if (style === "noise") {
    return `width: ${w}px;\nheight: ${h}px;\n${cssNoise()}`;
  }
  const bg = gradientCss(style, c1, c2).replace(/^background:\s*/i, "");
  return `width: ${w}px;\nheight: ${h}px;\nbackground: ${bg.trim()};`;
}

export function createWallpaperTool(allowed: Style[]): ToolComponent {
  const defaultStyle = allowed[0] ?? "linear";
  return function WallpaperTool() {
    const [style, setStyle] = useState<Style>(defaultStyle);
    const [c1, setC1] = useState("#6366f1");
    const [c2, setC2] = useState("#ec4899");
    const [w, setW] = useState(1920);
    const [h, setH] = useState(1080);
    const [copied, setCopied] = useState(false);

    const css = useMemo(() => wallpaperCss(style, normalizeHex(c1), normalizeHex(c2), w, h), [style, c1, c2, w, h]);
    const previewStyle = useMemo(() => {
      const base = { width: "100%", aspectRatio: `${w}/${h}` as const };
      if (style === "noise") {
        return {
          ...base,
          backgroundColor: normalizeHex(c1),
          backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='120' height='120'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4'/%3E%3C/filter%3E%3Crect width='120' height='120' filter='url(%23n)' opacity='0.15'/%3E%3C/svg%3E")`,
        };
      }
      if (style === "mesh") {
        const a = normalizeHex(c1);
        const b = normalizeHex(c2);
        return {
          ...base,
          background: `radial-gradient(at 20% 20%, ${a} 0, transparent 50%), radial-gradient(at 80% 30%, ${b} 0, transparent 50%), radial-gradient(at 50% 80%, ${a}99 0, transparent 50%)`,
        };
      }
      return { ...base, background: `linear-gradient(135deg, ${normalizeHex(c1)}, ${normalizeHex(c2)})` };
    }, [style, c1, c2, w, h]);

    const copyCss = async () => {
      if (await copyText(css)) {
        setCopied(true);
        window.setTimeout(() => setCopied(false), 1200);
        toast.success("CSS copied.");
      }
    };

    const downloadPng = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;
      if (style === "linear") {
        const g = ctx.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, normalizeHex(c1));
        g.addColorStop(1, normalizeHex(c2));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, w, h);
      } else if (style === "mesh") {
        ctx.fillStyle = normalizeHex(c2);
        ctx.fillRect(0, 0, w, h);
        const blobs = [
          { x: w * 0.2, y: h * 0.2, c: normalizeHex(c1) },
          { x: w * 0.8, y: h * 0.3, c: normalizeHex(c2) },
          { x: w * 0.5, y: h * 0.8, c: normalizeHex(c1) },
        ];
        for (const b of blobs) {
          const rad = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, Math.max(w, h) * 0.45);
          rad.addColorStop(0, b.c);
          rad.addColorStop(1, "transparent");
          ctx.fillStyle = rad;
          ctx.fillRect(0, 0, w, h);
        }
      } else {
        ctx.fillStyle = normalizeHex(c1);
        ctx.fillRect(0, 0, w, h);
      }
      canvas.toBlob((blob) => {
        if (blob) downloadBlob(blob, `wallpaper-${w}x${h}.png`);
      }, "image/png");
    };

    const rail = (
      <>
        <div className="space-y-4 border-b-2 border-ink p-4">
          {allowed.length > 1 ? (
            <Segmented<Style>
              label="Style"
              value={style}
              onChange={setStyle}
              options={allowed.map((v) => ({ value: v, label: v === "mesh" ? "Mesh" : v === "noise" ? "Noise" : "Linear" }))}
            />
          ) : null}
          <label className="flex flex-col gap-1">
            <span className="text-[12px] font-bold">Color 1</span>
            <input type="color" value={normalizeHex(c1)} onChange={(e) => setC1(e.target.value)} className="h-10 w-full cursor-pointer rounded-[6px] border-2 border-ink" />
          </label>
          {style !== "noise" ? (
            <label className="flex flex-col gap-1">
              <span className="text-[12px] font-bold">Color 2</span>
              <input type="color" value={normalizeHex(c2)} onChange={(e) => setC2(e.target.value)} className="h-10 w-full cursor-pointer rounded-[6px] border-2 border-ink" />
            </label>
          ) : null}
          <Slider label="Width" value={w} onChange={setW} min={640} max={3840} step={80} format={(v) => `${v}px`} />
          <Slider label="Height" value={h} onChange={setH} min={480} max={2160} step={80} format={(v) => `${v}px`} />
        </div>
        <RailSection title="Export">
          <button type="button" onClick={() => void downloadPng()} className="flex h-9 w-full items-center justify-center gap-2 rounded-[6px] border-2 border-ink text-[12px] font-bold hover:bg-hover">
            <Download className="size-3.5" aria-hidden /> PNG
          </button>
        </RailSection>
      </>
    );

    return (
      <ToolFrame rail={rail} status={`${w}×${h} · ${style}`} tone="ok">
        <PaneBar
          actions={
            <BarButton type="button" onClick={() => void copyCss()}>
              {copied ? <Check aria-hidden /> : <Copy aria-hidden />} Copy CSS
            </BarButton>
          }
        />
        <div className="flex min-h-0 flex-1 flex-col gap-4 p-4">
          <div className="min-h-[240px] flex-1 overflow-hidden rounded-[10px] border-2 border-ink shadow-hard" style={previewStyle} />
          <pre className="overflow-x-auto rounded-[6px] border-2 border-ink bg-field p-3 font-mono text-[12px] whitespace-pre-wrap">{css}</pre>
        </div>
      </ToolFrame>
    );
  };
}

export const BackgroundGeneratorTool = createWallpaperTool(["linear", "mesh", "noise"]);
export const MeshGradientGeneratorTool = createWallpaperTool(["mesh"]);