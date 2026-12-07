"use client";

import { Check, Copy, Download, Plus, Shuffle, Trash2 } from "lucide-react";
import { useCallback, useMemo, useRef, useState } from "react";
import { Field, Segmented, Slider } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { copyText, downloadBlob } from "@/lib/download";
import { BarButton, PaneBar, ToolFrame } from "../shared/frame";
import type { ToolComponent } from "../types";
import {
  DEFAULT_GRADIENT,
  GRADIENT_PRESETS,
  addStop,
  cloneModel,
  gradientBackgroundCss,
  gradientDeclaration,
  gradientToPngBlob,
  newStopId,
  normalizeHex,
  randomModel,
  type GradientModel,
  type GradientStop,
  type GradientType,
} from "./gradients";
import type { Dispatch, SetStateAction } from "react";

function StopSwatch({ color, onChange }: { color: string; onChange: (hex: string) => void }) {
  const inputRef = useRef<HTMLInputElement>(null);
  const fill = normalizeHex(color);
  return (
    <>
      <button
        type="button"
        className="size-9 shrink-0 rounded-[6px] border-2 border-ink"
        style={{ background: fill }}
        aria-label="Pick stop color"
        onClick={() => inputRef.current?.click()}
      />
      <input
        ref={inputRef}
        type="color"
        className="sr-only"
        value={fill}
        onChange={(e) => onChange(e.target.value)}
      />
    </>
  );
}

function StopTrack({
  layer,
  stops,
  onMove,
}: {
  layer: string;
  stops: GradientStop[];
  onMove: (id: string, position: number) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const drag = (id: string, clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const pct = Math.max(0, Math.min(100, ((clientX - r.left) / r.width) * 100));
    onMove(id, Math.round(pct));
  };
  return (
    <div
      ref={trackRef}
      className="relative h-9 rounded-full border-2 border-ink"
      style={{ background: layer }}
      aria-hidden
    >
      {stops.map((stop) => (
        <button
          key={stop.id}
          type="button"
          className="absolute top-1/2 z-10 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper shadow-[0_0_0_2px_var(--ink)] touch-none"
          style={{ left: `${stop.position}%`, background: normalizeHex(stop.color) }}
          aria-label={`Stop at ${stop.position}%`}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            drag(stop.id, e.clientX);
          }}
          onPointerMove={(e) => {
            if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
            drag(stop.id, e.clientX);
          }}
        />
      ))}
    </div>
  );
}

export const GradientGeneratorTool: ToolComponent = function GradientGeneratorTool() {
  const [model, setModel] = useState<GradientModel>(() => cloneModel(DEFAULT_GRADIENT));
  const [exportW, setExportW] = useState(1920);
  const [exportH, setExportH] = useState(1080);
  const [cssCopied, setCssCopied] = useState(false);

  const layer = useMemo(() => gradientBackgroundCss(model), [model]);
  const css = useMemo(() => gradientDeclaration(model), [model]);

  const updateStop = useCallback((id: string, patch: Partial<GradientStop>) => {
    setModel((m) => ({
      ...m,
      stops: m.stops.map((s) => (s.id === id ? { ...s, ...patch, color: patch.color ? normalizeHex(patch.color) : s.color } : s)),
    }));
  }, []);

  const removeStop = useCallback((id: string) => {
    setModel((m) => {
      if (m.stops.length <= 2) return m;
      return { ...m, stops: m.stops.filter((s) => s.id !== id) };
    });
  }, []);

  const applyPreset = (preset: GradientModel) => {
    setModel(cloneModel({ ...preset, stops: preset.stops.map((s) => ({ ...s, id: newStopId() })) }));
  };

  const copyCss = async () => {
    if (await copyText(css)) {
      setCssCopied(true);
      window.setTimeout(() => setCssCopied(false), 1200);
      toast.success("CSS copied.");
    } else toast.error("Clipboard blocked.");
  };

  const downloadPng = async () => {
    try {
      const blob = await gradientToPngBlob(model, exportW, exportH);
      downloadBlob(blob, "gradient.png");
      toast.success("PNG downloaded.");
    } catch {
      toast.error("Could not export PNG.");
    }
  };

  return (
    <ToolFrame status={layer} tone="ok" rail={<GradientRail model={model} setModel={setModel} layer={layer} updateStop={updateStop} removeStop={removeStop} applyPreset={applyPreset} exportW={exportW} exportH={exportH} setExportW={setExportW} setExportH={setExportH} onDownloadPng={() => void downloadPng()} />}>
      <PaneBar
        actions={
          <>
            <BarButton type="button" onClick={() => setModel(randomModel())}>
              <Shuffle aria-hidden /> Random
            </BarButton>
            <BarButton type="button" onClick={() => void copyCss()}>
              {cssCopied ? <Check aria-hidden /> : <Copy aria-hidden />} Copy CSS
            </BarButton>
            <BarButton type="button" onClick={() => void downloadPng()}>
              <Download aria-hidden /> PNG
            </BarButton>
          </>
        }
      />
      <div className="flex min-h-0 flex-1 flex-col p-4">
        <div
          className="min-h-[280px] flex-1 rounded-[10px] border-2 border-ink shadow-hard sm:min-h-[360px]"
          style={{ background: layer }}
          aria-label="Gradient preview"
        />
        <p className="label mt-4 text-[10px]">CSS</p>
        <pre className="mt-1.5 overflow-x-auto rounded-[6px] border-2 border-ink bg-field px-3 py-2.5 font-mono text-[12.5px] leading-relaxed whitespace-pre-wrap">{css}</pre>
      </div>
    </ToolFrame>
  );
};

function GradientRail({
  model,
  setModel,
  layer,
  updateStop,
  removeStop,
  applyPreset,
  exportW,
  exportH,
  setExportW,
  setExportH,
  onDownloadPng,
}: {
  model: GradientModel;
  setModel: Dispatch<SetStateAction<GradientModel>>;
  layer: string;
  updateStop: (id: string, patch: Partial<GradientStop>) => void;
  removeStop: (id: string) => void;
  applyPreset: (preset: GradientModel) => void;
  exportW: number;
  exportH: number;
  setExportW: (n: number) => void;
  setExportH: (n: number) => void;
  onDownloadPng: () => void;
}) {
  const showAngle = model.type === "linear" || model.type === "conic";

  return (
    <div className="flex flex-col gap-5 p-4">
      <Field label="Type">
        {(id) => (
          <Segmented<GradientType>
            label="Gradient type"
            value={model.type}
            onChange={(type) => setModel((m) => ({ ...m, type }))}
            options={[
              { value: "linear", label: "Linear" },
              { value: "radial", label: "Radial" },
              { value: "conic", label: "Conic" },
            ]}
          />
        )}
      </Field>

      {showAngle ? (
        <Slider
          label={model.type === "conic" ? "Start angle" : "Angle"}
          value={model.angle}
          onChange={(angle) => setModel((m) => ({ ...m, angle }))}
          min={0}
          max={360}
          format={(v) => `${v}°`}
        />
      ) : null}

      <div>
        <div className="mb-2 flex items-center justify-between">
          <p className="text-[12px] font-bold">Stops</p>
          <button
            type="button"
            className="grid size-7 place-items-center rounded-[5px] border-2 border-ink hover:bg-hover"
            aria-label="Add color stop"
            onClick={() => setModel((m) => addStop(m))}
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
        </div>
        <StopTrack layer={layer} stops={model.stops} onMove={(id, position) => updateStop(id, { position })} />
        <ul className="mt-3 flex flex-col gap-2">
          {model.stops.map((stop) => (
            <li key={stop.id} className="flex items-center gap-1.5">
              <StopSwatch color={stop.color} onChange={(color) => updateStop(stop.id, { color })} />
              <input
                value={stop.color}
                onChange={(e) => updateStop(stop.id, { color: e.target.value })}
                onBlur={() => updateStop(stop.id, { color: normalizeHex(stop.color) })}
                spellCheck={false}
                className="field min-w-0 flex-1 font-mono text-[11.5px]"
                aria-label="Stop color HEX"
              />
              <input
                type="number"
                min={0}
                max={100}
                value={stop.position}
                onChange={(e) => updateStop(stop.id, { position: Number(e.target.value) })}
                className="field w-14 px-1 text-center font-mono text-[12px] tabular-nums"
                aria-label="Stop position percent"
              />
              <span className="text-[11px] font-bold text-ink-3">%</span>
              <button
                type="button"
                disabled={model.stops.length <= 2}
                onClick={() => removeStop(stop.id)}
                className="grid size-8 shrink-0 place-items-center rounded-[5px] text-ink-3 hover:bg-hover hover:text-danger disabled:opacity-30"
                aria-label="Remove stop"
              >
                <Trash2 className="size-3.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="label mb-2 text-[10px]">Presets</p>
        <div className="grid grid-cols-2 gap-2">
          {GRADIENT_PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => applyPreset(p.model)}
              className="overflow-hidden rounded-[6px] border-2 border-ink text-left shadow-hard-sm transition-transform hover:-translate-x-px hover:-translate-y-px"
            >
              <span className="block h-10 w-full" style={{ background: gradientBackgroundCss(p.model) }} aria-hidden />
              <span className="block border-t-2 border-ink bg-paper px-2 py-1 text-[11px] font-bold">{p.name}</span>
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="label mb-2 text-[10px]">Export image</p>
        <div className="flex gap-2">
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-mono text-[9px] font-bold text-ink-3">Width</span>
            <input
              type="number"
              min={1}
              max={8192}
              value={exportW}
              onChange={(e) => setExportW(Number(e.target.value) || 1920)}
              className="field h-9 font-mono text-[12px]"
            />
          </label>
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="font-mono text-[9px] font-bold text-ink-3">Height</span>
            <input
              type="number"
              min={1}
              max={8192}
              value={exportH}
              onChange={(e) => setExportH(Number(e.target.value) || 1080)}
              className="field h-9 font-mono text-[12px]"
            />
          </label>
        </div>
        <button
          type="button"
          onClick={onDownloadPng}
          className="mt-2 flex h-9 w-full items-center justify-center gap-2 rounded-[6px] border-2 border-ink bg-paper text-[12px] font-bold hover:bg-hover"
        >
          <Download className="size-3.5" aria-hidden /> Download PNG
        </button>
      </div>
    </div>
  );
}