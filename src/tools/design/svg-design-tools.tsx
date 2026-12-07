"use client";

import { useEffect, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { BarButton, Notice, PaneBar, ToolFrame } from "../shared/frame";
import { inspectSvg, optimizeSvg } from "./design-generators";
import type { ToolProps } from "../types";

function SvgDrop({ onSvg }: { onSvg: (s: string) => void }) {
  return (
    <div className="p-3">
      <Dropzone
        title="Open SVG"
        accept=".svg,image/svg+xml"
        compact
        pasteAnywhere
        onFiles={async (files) => onSvg(await files[0]!.text())}
        onText={(t) => {
          if (t.includes("<svg")) onSvg(t);
        }}
      />
    </div>
  );
}

export function SvgInspectorTool(_props: ToolProps) {
  const [svg, setSvg] = useState("");
  const report = svg.trim() ? inspectSvg(svg) : "Open an .svg file or paste markup.";
  return (
    <ToolFrame status={svg ? "ok" : "idle"} rail={<Notice tone="info">Parses dimensions and tag counts locally.</Notice>}>
      <PaneBar>
        <span className="label text-[10px]">SVG inspector</span>
      </PaneBar>
      <div className="grid min-h-0 flex-1 gap-2 p-3 lg:grid-cols-2">
        <textarea
          className="min-h-[280px] w-full rounded border-2 border-ink bg-paper p-3 font-mono text-xs"
          value={svg}
          onChange={(e) => setSvg(e.target.value)}
          placeholder="Paste SVG…"
          spellCheck={false}
        />
        <pre className="min-h-[280px] overflow-auto rounded border-2 border-ink bg-paper p-3 text-xs whitespace-pre-wrap">{report}</pre>
      </div>
      <SvgDrop onSvg={setSvg} />
    </ToolFrame>
  );
}

export function SvgOptimizerTool(_props: ToolProps) {
  const [svg, setSvg] = useState("");
  const out = svg.trim() ? optimizeSvg(svg) : "";
  return (
    <ToolFrame status={out ? "ok" : "idle"}>
      <PaneBar actions={out ? <BarButton onClick={() => void navigator.clipboard.writeText(out)}>Copy</BarButton> : null}>
        <span className="label text-[10px]">SVG optimizer</span>
      </PaneBar>
      <div className="grid min-h-0 flex-1 gap-2 p-3 lg:grid-cols-2">
        <textarea className="min-h-[280px] w-full rounded border-2 border-ink p-3 font-mono text-xs" value={svg} onChange={(e) => setSvg(e.target.value)} placeholder="Paste SVG…" />
        <textarea className="min-h-[280px] w-full rounded border-2 border-ink p-3 font-mono text-xs" readOnly value={out} placeholder="Minified output" />
      </div>
      <SvgDrop onSvg={setSvg} />
    </ToolFrame>
  );
}

export function SvgToPngTool(_props: ToolProps) {
  const [url, setUrl] = useState<string | null>(null);
  const [size, setSize] = useState(512);
  useEffect(() => {
    return () => {
      if (url?.startsWith("blob:")) URL.revokeObjectURL(url);
    };
  }, [url]);

  const rasterize = async (text: string) => {
    const blob = new Blob([text], { type: "image/svg+xml" });
    const img = new Image();
    const u = URL.createObjectURL(blob);
    await new Promise<void>((res, rej) => {
      img.onload = () => res();
      img.onerror = rej;
      img.src = u;
    });
    const base = Math.max(img.width || size, img.height || size, 1);
    const scale = size / base;
    const w = Math.round((img.width || size) * scale);
    const h = Math.round((img.height || size) * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    canvas.getContext("2d")!.drawImage(img, 0, 0, w, h);
    URL.revokeObjectURL(u);
    setUrl((p) => {
      if (p?.startsWith("blob:")) URL.revokeObjectURL(p);
      return canvas.toDataURL("image/png");
    });
  };

  return (
    <ToolFrame status={url ? "ok" : "idle"} rail={<Notice tone="info">Rasterizes in canvas; download via right-click save.</Notice>}>
      <PaneBar>
        <label className="flex items-center gap-2 text-xs font-bold">
          Max side
          <input type="range" min={64} max={2048} value={size} onChange={(e) => setSize(Number(e.target.value))} />
          {size}px
        </label>
      </PaneBar>
      <SvgDrop onSvg={(s) => void rasterize(s)} />
      {url ? <img src={url} alt="PNG preview" className="mx-auto max-h-80 p-4" /> : null}
    </ToolFrame>
  );
}

export function SvgToolsTool(_props: ToolProps) {
  const [tab, setTab] = useState<"inspect" | "optimize" | "png">("inspect");
  return (
    <div className="flex flex-col">
      <PaneBar>
        {(["inspect", "optimize", "png"] as const).map((t) => (
          <BarButton key={t} className={tab === t ? "bg-hover" : ""} onClick={() => setTab(t)}>
            {t}
          </BarButton>
        ))}
      </PaneBar>
      {tab === "inspect" ? <SvgInspectorTool slug="svg-tools" /> : tab === "optimize" ? <SvgOptimizerTool slug="svg-tools" /> : <SvgToPngTool slug="svg-tools" />}
    </div>
  );
}