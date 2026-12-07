"use client";

import { Download, X } from "lucide-react";
import { unzipSync } from "fflate";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { Button } from "@/components/ui/button";
import { Slider } from "@/components/ui/controls";
import { downloadBlob } from "@/lib/download";
import { detectFile } from "@/lib/files/detect";
import { formatBytes } from "@/lib/utils";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { RailSection } from "../shared/options";
import type { ToolComponent } from "../types";
import { parseIconSizeFromName } from "./app-icons";
import { runImage } from "./run";

interface IconPreview {
  name: string;
  size: number;
  url: string;
}

export function createIconPackTool(config: {
  op: "app-icons" | "favicon-pack";
  filePrefix: string;
  zipDefault: string;
  title: string;
  hint: string;
}): ToolComponent {
  return function IconPackTool() {
    const [file, setFile] = useState<File | null>(null);
    const [sourceUrl, setSourceUrl] = useState<string | null>(null);
    const [baseSize, setBaseSize] = useState(config.op === "app-icons" ? 1024 : 256);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [zipBytes, setZipBytes] = useState<Uint8Array | null>(null);
    const [zipName, setZipName] = useState(config.zipDefault);
    const [icons, setIcons] = useState<IconPreview[]>([]);
    const [masterSize, setMasterSize] = useState(0);

    useEffect(() => () => void (sourceUrl && URL.revokeObjectURL(sourceUrl)), [sourceUrl]);
    useEffect(
      () => () => {
        for (const i of icons) URL.revokeObjectURL(i.url);
      },
      [icons],
    );

    const status = useMemo(() => {
      if (busy) return "Building icon set…";
      if (icons.length) return `${icons.length} icons ready · ${zipName}`;
      if (file) return file.name;
      return "Drop an image to start";
    }, [busy, icons.length, zipName, file]);

    const clearResults = useCallback(() => {
      setIcons((prev) => {
        for (const i of prev) URL.revokeObjectURL(i.url);
        return [];
      });
      setZipBytes(null);
    }, []);

    const pick = async (f: File) => {
      const d = await detectFile(f);
      if (d.kind !== "image") {
        setError(`${f.name} is not an image.`);
        return;
      }
      setError(null);
      setFile(f);
      clearResults();
      if (sourceUrl) URL.revokeObjectURL(sourceUrl);
      setSourceUrl(URL.createObjectURL(f));
    };

    const run = useCallback(async () => {
      if (!file) return;
      setBusy(true);
      setError(null);
      clearResults();
      try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        const result = await runImage(bytes, file.name, config.op, config.op === "app-icons" ? { baseSize } : {});
        setZipBytes(result.bytes);
        setZipName(result.name);
        setMasterSize(result.width);

        const entries = unzipSync(result.bytes);
        const previews: IconPreview[] = [];
        const seen = new Set<number>();
        for (const [name, data] of Object.entries(entries)) {
          if (!name.startsWith(config.filePrefix) || !name.endsWith(".png")) continue;
          const size = parseIconSizeFromName(name);
          if (!size || seen.has(size)) continue;
          seen.add(size);
          previews.push({
            name,
            size,
            url: URL.createObjectURL(new Blob([data as Uint8Array<ArrayBuffer>], { type: "image/png" })),
          });
        }
        previews.sort((a, b) => b.size - a.size);
        setIcons(previews);
        if (!previews.length) throw new Error("No icons were produced.");
      } catch (e) {
        setError(e instanceof Error ? e.message : "Icon generation failed.");
      } finally {
        setBusy(false);
      }
    }, [file, baseSize, clearResults]);

    const rail = (
      <>
        {config.op === "app-icons" ? (
          <div className="border-b-2 border-ink p-4">
            <Slider label="Base size" value={baseSize} onChange={setBaseSize} min={128} max={1024} step={128} format={(v) => `${v}px`} />
            <p className="mt-2 text-[11px] text-ink-3">{config.hint}</p>
          </div>
        ) : (
          <div className="border-b-2 border-ink p-4 text-[11px] text-ink-3">{config.hint}</div>
        )}
        <RailSection title="Run">
          <Button variant="primary" disabled={!file || busy} onClick={() => void run()}>
            {config.title}
          </Button>
        </RailSection>
      </>
    );

    return (
      <ToolFrame rail={rail} status={status} tone={busy ? "busy" : icons.length ? "ok" : "idle"}>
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
                    if (sourceUrl) URL.revokeObjectURL(sourceUrl);
                    clearResults();
                    setFile(null);
                    setSourceUrl(null);
                  }}
                >
                  <X aria-hidden /> Start over
                </BarButton>
              }
            >
              <PaneTitle>{file.name}</PaneTitle>
            </PaneBar>
            <div className="min-h-0 flex-1 overflow-y-auto p-4">
              <p className="text-[13px] text-ink-2">{formatBytes(file.size)}</p>
              {error ? <Notice tone="error" className="mt-3">{error}</Notice> : null}
              {sourceUrl ? (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-start">
                  <div className="shrink-0">
                    <p className="label mb-1.5 text-[10px]">Source</p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={sourceUrl} alt="Source" className="max-h-40 max-w-[200px] rounded-[6px] border-2 border-ink object-contain" />
                  </div>
                  {icons.length ? (
                    <div className="min-w-0 flex-1">
                      <p className="label mb-2 text-[10px]">
                        Generated ({masterSize}px master · {icons.length} PNGs)
                      </p>
                      <ul className="grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] gap-3">
                        {icons.map((icon) => (
                          <li key={icon.name} className="card-flat flex flex-col items-center gap-1 border-2 border-ink p-2">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={icon.url} alt="" className="size-12 object-contain" />
                            <span className="font-mono text-[10px] font-bold">{icon.size}px</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <p className="text-[13px] text-ink-3 sm:pt-6">{config.title} to preview all sizes.</p>
                  )}
                </div>
              ) : null}
              {zipBytes ? (
                <Button
                  className="mt-6"
                  variant="primary"
                  onClick={() =>
                    downloadBlob(new Blob([zipBytes as Uint8Array<ArrayBuffer>], { type: "application/zip" }), zipName)
                  }
                >
                  <Download aria-hidden /> Download ZIP ({formatBytes(zipBytes.length)})
                </Button>
              ) : null}
            </div>
          </div>
        )}
      </ToolFrame>
    );
  };
}