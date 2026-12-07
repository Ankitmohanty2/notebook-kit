"use client";

import { Download, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/download";
import { detectFile } from "@/lib/files/detect";
import { formatBytes } from "@/lib/utils";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { OptionsPanel, RailSection, useOptions } from "../shared/options";
import { useHandoff } from "../shared/use-tool-input";
import type { OptionSpec, ToolProps } from "../types";
import { paintTextOnImage } from "./text-on-image";

const SPECS: OptionSpec[] = [
  { type: "text", key: "text", label: "Text", default: "Your text here", maxLength: 500 },
  { type: "slider", key: "fontSize", label: "Font size (px)", default: 48, min: 12, max: 200, step: 1 },
  {
    type: "select",
    key: "fontFamily",
    label: "Font",
    default: "system-ui, sans-serif",
    choices: [
      { value: "system-ui, sans-serif", label: "System" },
      { value: "Georgia, serif", label: "Georgia" },
      { value: "Impact, sans-serif", label: "Impact" },
      { value: "'Courier New', monospace", label: "Courier" },
      { value: "'Times New Roman', serif", label: "Times" },
    ],
  },
  { type: "color", key: "fill", label: "Text colour", default: "#ffffff" },
  { type: "color", key: "stroke", label: "Outline colour", default: "#000000" },
  { type: "slider", key: "strokeWidth", label: "Outline width (px)", default: 4, min: 0, max: 16, step: 1 },
  { type: "slider", key: "opacity", label: "Opacity", default: 1, min: 0.2, max: 1, step: 0.05 },
  { type: "slider", key: "padding", label: "Inset (px)", default: 28, min: 8, max: 120, step: 4 },
  {
    type: "select",
    key: "position",
    label: "Position",
    default: "bottom",
    choices: [
      { value: "top-left", label: "Top left" },
      { value: "top", label: "Top centre" },
      { value: "top-right", label: "Top right" },
      { value: "center-left", label: "Middle left" },
      { value: "center", label: "Centre" },
      { value: "center-right", label: "Middle right" },
      { value: "bottom-left", label: "Bottom left" },
      { value: "bottom", label: "Bottom centre" },
      { value: "bottom-right", label: "Bottom right" },
    ],
  },
  { type: "toggle", key: "bold", label: "Bold", default: true },
  {
    type: "select",
    key: "format",
    label: "Download format",
    default: "png",
    choices: [
      { value: "png", label: "PNG" },
      { value: "jpeg", label: "JPEG" },
      { value: "webp", label: "WebP" },
    ],
  },
];

const MIME: Record<string, string> = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
};

function downloadName(original: string, format: string) {
  const base = original.replace(/\.[^.]+$/, "") || "image";
  const ext = format === "jpeg" ? "jpg" : format;
  return `${base}-text.${ext}`;
}

async function canvasToBlob(canvas: HTMLCanvasElement, format: string): Promise<Blob> {
  const mime = MIME[format] ?? "image/png";
  const quality = format === "png" ? undefined : 0.92;
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not encode image."))), mime, quality);
  });
}

export function AddTextToImageTool({ slug }: ToolProps) {
  const { values, set } = useOptions(SPECS);
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const drawPreview = useCallback(async () => {
    if (!file || !canvasRef.current) return;
    const img = new Image();
    const url = URL.createObjectURL(file);
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = rej;
      img.src = url;
    });
    const canvas = canvasRef.current;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    paintTextOnImage(ctx, canvas.width, canvas.height, values);
    URL.revokeObjectURL(url);
    setPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return canvas.toDataURL("image/png");
    });
  }, [file, values]);

  useEffect(() => {
    if (file) void drawPreview();
  }, [file, drawPreview]);

  const pick = async (f: File) => {
    const d = await detectFile(f);
    if (d.kind !== "image") {
      setError(`${f.name} is not an image.`);
      return;
    }
    setError(null);
    setFile(f);
  };

  useHandoff(slug, ({ files }) => files[0] && void pick(files[0]));

  const download = async () => {
    if (!file || !canvasRef.current) return;
    setBusy(true);
    setError(null);
    try {
      await drawPreview();
      const format = String(values.format ?? "png");
      const blob = await canvasToBlob(canvasRef.current, format);
      downloadBlob(blob, downloadName(file.name, format));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Download failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <ToolFrame
      rail={
        <>
          <OptionsPanel specs={SPECS} values={values} onChange={set} />
          <RailSection title="Download">
            <Button variant="primary" disabled={!file || busy} onClick={() => void download()}>
              <Download aria-hidden />
              {busy ? "Preparing…" : "Download image"}
            </Button>
          </RailSection>
          <Notice tone="info">Adjust the options — the preview updates instantly. The download matches the preview.</Notice>
        </>
      }
      status={busy ? "Encoding…" : file ? "Preview updated" : "Add a photo"}
      tone={busy ? "busy" : file ? "ok" : "idle"}
    >
      {!file ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <Dropzone title="Drop an image" accept="image/*" onFiles={(fs) => void pick(fs[0])} onReject={setError}>
            {error ? <Notice tone="error">{error}</Notice> : null}
          </Dropzone>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <PaneBar
            actions={
              <BarButton
                onClick={() => {
                  setFile(null);
                  setPreviewUrl(null);
                }}
              >
                <X aria-hidden /> Start over
              </BarButton>
            }
          >
            <PaneTitle>{file.name}</PaneTitle>
          </PaneBar>
          <canvas ref={canvasRef} className="hidden" aria-hidden />
          <div className="flex flex-col gap-4 p-4">
            {error ? <Notice tone="error">{error}</Notice> : null}
            <p className="text-[13px] text-ink-2">{formatBytes(file.size)}</p>
            {previewUrl ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={previewUrl} alt="Preview with text" className="max-h-[min(55vh,560px)] w-full object-contain" />
            ) : null}
          </div>
        </div>
      )}
    </ToolFrame>
  );
}