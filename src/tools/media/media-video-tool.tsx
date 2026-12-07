"use client";

import { useEffect, useRef, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { downloadBlob } from "@/lib/download";
import { BarButton, Notice, PaneBar, ToolFrame } from "../shared/frame";
import { OptionsPanel, RailSection, useOptions } from "../shared/options";
import type { OptionSpec, ToolProps } from "../types";

export type VideoMode = "inspector" | "frames" | "thumbnails" | "mute" | "extract-audio";

const specsFor = (mode: VideoMode): OptionSpec[] => {
  if (mode === "frames" || mode === "thumbnails")
    return [{ type: "slider", key: "count", label: "Frame count", default: 6, min: 2, max: 20 }];
  if (mode === "extract-audio") return [{ type: "slider", key: "fade", label: "Fade sec", default: 0, min: 0, max: 2, step: 0.1 }];
  return [];
};

export function mediaVideoTool(mode: VideoMode, action: string) {
  return function VideoTool({ slug }: ToolProps) {
    const specs = specsFor(mode);
    const { values, set } = useOptions(specs);
    const [file, setFile] = useState<File | null>(null);
    const [url, setUrl] = useState<string | null>(null);
    const [info, setInfo] = useState<string | null>(null);
    const [shots, setShots] = useState<string[]>([]);
    const videoRef = useRef<HTMLVideoElement>(null);

    useEffect(() => {
      return () => {
        if (url) URL.revokeObjectURL(url);
      };
    }, [url]);

    const pick = (f: File) => {
      setFile(f);
      setShots([]);
      setInfo(null);
      setUrl((u) => {
        if (u) URL.revokeObjectURL(u);
        return URL.createObjectURL(f);
      });
    };

    const run = async () => {
      const v = videoRef.current;
      if (!v || !file) return;
      await new Promise<void>((res) => {
        if (v.readyState >= 1) res();
        else v.onloadedmetadata = () => res();
      });

      if (mode === "inspector") {
        setInfo([`File: ${file.name}`, `Duration: ${v.duration.toFixed(2)}s`, `Size: ${(file.size / 1024 / 1024).toFixed(2)} MB`, `Dimensions: ${v.videoWidth}×${v.videoHeight}`].join("\n"));
        return;
      }

      const count = Number(values.count ?? 6);
      const urls: string[] = [];
      for (let i = 0; i < count; i++) {
        v.currentTime = mode === "frames" ? (i / Math.max(1, count - 1)) * Math.max(0, v.duration - 0.05) : (i / count) * v.duration;
        await new Promise((r) => {
          v.onseeked = () => r(null);
        });
        const canvas = document.createElement("canvas");
        canvas.width = v.videoWidth;
        canvas.height = v.videoHeight;
        canvas.getContext("2d")!.drawImage(v, 0, 0);
        urls.push(canvas.toDataURL("image/jpeg", 0.85));
      }
      setShots(urls);

      if (mode === "mute" || mode === "extract-audio") {
        setInfo(
          mode === "mute"
            ? "Re-encode to silent WebM requires MediaRecorder in a follow-up step; use frame export meanwhile."
            : "Use Extract Audio tool with the same file for WAV export via Web Audio decode.",
        );
      }
    };

    return (
      <ToolFrame
        status={info ?? (file ? "ok" : "idle")}
        rail={
          <RailSection title="Settings">
            <OptionsPanel specs={specs} values={values} onChange={set} />
            <Notice tone="info">Video processing stays in your browser; long files may be slow.</Notice>
          </RailSection>
        }
      >
        <PaneBar actions={<BarButton onClick={() => void run()} disabled={!file}>{action}</BarButton>}>
          <span className="label text-[10px]">{action}</span>
        </PaneBar>
        <Dropzone title="Drop video" accept="video/*" onFiles={(f) => pick(f[0]!)} />
        {url ? <video ref={videoRef} src={url} className="mx-auto max-h-64 p-4" muted playsInline controls /> : null}
        {info ? <pre className="mx-4 mb-4 whitespace-pre-wrap rounded border-2 border-ink bg-paper p-3 text-xs">{info}</pre> : null}
        {shots.length ? (
          <div className="grid grid-cols-3 gap-2 p-4">
            {shots.map((s, i) => (
              <figure key={i} className="border-2 border-ink">
                <img src={s} alt={`Frame ${i + 1}`} className="w-full" />
                <figcaption className="p-1 text-center text-[10px]">
                  <button type="button" className="font-bold underline" onClick={() => downloadBlob(dataUrlToBlob(s), `${slug}-${i + 1}.jpg`)}>
                    Save
                  </button>
                </figcaption>
              </figure>
            ))}
          </div>
        ) : null}
      </ToolFrame>
    );
  };
}

function dataUrlToBlob(data: string) {
  const [head, body] = data.split(",");
  const mime = head?.match(/:(.*?);/)?.[1] ?? "image/jpeg";
  const bin = atob(body ?? "");
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}