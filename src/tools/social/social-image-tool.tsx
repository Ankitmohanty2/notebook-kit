"use client";

import { Download } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { BarButton, Notice, PaneBar, ToolFrame } from "../shared/frame";
import { OptionsPanel, RailSection, useOptions } from "../shared/options";
import type { OptionSpec, ToolProps } from "../types";

export interface SocialPreset {
  w: number;
  h: number;
  title: string;
  subtitle?: string;
}

const DEFAULT_OPTS: OptionSpec[] = [
  { type: "text", key: "headline", label: "Headline", default: "Your headline" },
  { type: "text", key: "sub", label: "Subtitle", default: "Supporting line" },
  { type: "color", key: "bg", label: "Background", default: "#1e1b4b" },
  { type: "color", key: "fg", label: "Text", default: "#ffffff" },
  { type: "slider", key: "padding", label: "Padding", default: 48, min: 16, max: 120 },
];

export function socialImageTool(preset: SocialPreset) {
  return function SocialImageTool({ slug }: ToolProps) {
    const { values, set } = useOptions(DEFAULT_OPTS);
    const [file, setFile] = useState<File | null>(null);
    const [imgUrl, setImgUrl] = useState<string | null>(null);
    const [outUrl, setOutUrl] = useState<string | null>(null);

    useEffect(() => {
      return () => {
        if (imgUrl) URL.revokeObjectURL(imgUrl);
      };
    }, [imgUrl]);
    useEffect(() => {
      return () => {
        if (outUrl) URL.revokeObjectURL(outUrl);
      };
    }, [outUrl]);

    const size = useMemo(() => ({ w: preset.w, h: preset.h }), [preset.w, preset.h]);

    const render = async () => {
      const canvas = document.createElement("canvas");
      canvas.width = size.w;
      canvas.height = size.h;
      const ctx = canvas.getContext("2d")!;
      ctx.fillStyle = String(values.bg);
      ctx.fillRect(0, 0, size.w, size.h);
      if (imgUrl) {
        const img = new Image();
        await new Promise<void>((res, rej) => {
          img.onload = () => res();
          img.onerror = rej;
          img.src = imgUrl;
        });
        const scale = Math.max(size.w / img.width, size.h / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (size.w - dw) / 2, (size.h - dh) / 2, dw, dh);
        ctx.fillStyle = "rgba(0,0,0,0.45)";
        ctx.fillRect(0, size.h * 0.55, size.w, size.h * 0.45);
      }
      const pad = Number(values.padding);
      ctx.fillStyle = String(values.fg);
      ctx.font = `bold ${Math.round(size.w * 0.06)}px system-ui,sans-serif`;
      ctx.fillText(String(values.headline), pad, size.h - pad - 40);
      ctx.font = `${Math.round(size.w * 0.035)}px system-ui,sans-serif`;
      ctx.fillText(String(values.sub), pad, size.h - pad);
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
      if (!blob) return;
      setOutUrl((u) => {
        if (u) URL.revokeObjectURL(u);
        return URL.createObjectURL(blob);
      });
    };

    return (
      <ToolFrame
        status={`${preset.w}×${preset.h} · ${preset.title}`}
        rail={
          <RailSection title="Layout">
            <OptionsPanel specs={DEFAULT_OPTS} values={values} onChange={set} />
            <Notice tone="info">Designed for {preset.title}. Export is PNG.</Notice>
          </RailSection>
        }
      >
        <PaneBar
          actions={
            <BarButton onClick={() => void render()}>
              <Download className="size-3.5" aria-hidden /> Render
            </BarButton>
          }
        >
          <span className="label text-[10px]">{preset.title}</span>
        </PaneBar>
        <Dropzone
          title="Background photo (optional)"
          accept="image/*"
          onFiles={(f) => {
            setFile(f[0] ?? null);
            setImgUrl((u) => {
              if (u) URL.revokeObjectURL(u);
              return f[0] ? URL.createObjectURL(f[0]) : null;
            });
          }}
        />
        <div className="flex justify-center p-4">
          {outUrl ? (
            <img src={outUrl} alt="Preview" className="max-h-96 border-2 border-ink" />
          ) : (
            <div className="flex aspect-video w-full max-w-lg items-center justify-center border-2 border-dashed border-ink text-sm text-ink-3">Preview after Render</div>
          )}
        </div>
      </ToolFrame>
    );
  };
}