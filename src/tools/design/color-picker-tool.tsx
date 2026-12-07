"use client";

import { Check, Copy, Pipette } from "lucide-react";
import { Popover } from "radix-ui";
import { useCallback, useMemo, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from "react";
import { toast } from "@/components/ui/toast";
import { copyText } from "@/lib/download";
import { cn } from "@/lib/utils";
import { BarButton, PaneBar, PaneTabs, ToolFrame } from "../shared/frame";
import type { ToolComponent } from "../types";
import {
  colorFormats,
  harmonyColors,
  hsvToRgb,
  hslToRgb,
  parseHex,
  paletteFromHue,
  clamp255,
  rgbToHsv,
  rgbToHsl,
  rgbaToHex,
  tintsAndShades,
  type Hsla,
  type Rgba,
} from "./colors";

type Tab = "convert" | "harmonies" | "scale" | "palette";

const DEFAULT_HEX = "#7b9cff";

const HUE_RAINBOW =
  "linear-gradient(90deg,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)";

const CHECKER =
  "linear-gradient(45deg,var(--line-soft) 25%,transparent 25%,transparent 75%,var(--line-soft) 75%),linear-gradient(45deg,var(--line-soft) 25%,transparent 25%,transparent 75%,var(--line-soft) 75%)";

function usePointerSurface(onPick: (x: number, y: number) => void) {
  const ref = useRef<HTMLDivElement>(null);
  const pickAt = useCallback(
    (clientX: number, clientY: number) => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) return;
      const x = Math.max(0, Math.min(1, (clientX - r.left) / r.width));
      const y = Math.max(0, Math.min(1, (clientY - r.top) / r.height));
      onPick(x, y);
    },
    [onPick],
  );
  const onPointerDown = (e: ReactPointerEvent) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pickAt(e.clientX, e.clientY);
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    if (e.buttons !== 1 && !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    pickAt(e.clientX, e.clientY);
  };
  return { ref, onPointerDown, onPointerMove };
}

function PickerThumb({ left, top }: { left: string; top: string }) {
  return (
    <span
      className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper shadow-[0_0_0_2px_var(--ink)]"
      style={{ left, top }}
      aria-hidden
    />
  );
}

function SvPlane({
  hue,
  s,
  v,
  onChange,
  compact,
}: {
  hue: number;
  s: number;
  v: number;
  onChange: (s: number, v: number) => void;
  compact?: boolean;
}) {
  const onPick = useCallback(
    (x: number, y: number) => onChange(Math.min(100, x * 100), Math.min(100, (1 - y) * 100)),
    [onChange],
  );
  const { ref, onPointerDown, onPointerMove } = usePointerSurface(onPick);
  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Saturation and brightness"
      aria-valuenow={s}
      tabIndex={0}
      className={cn(
        "relative w-full min-w-0 touch-none rounded-[6px] border-2 border-ink select-none",
        compact ? "h-36" : "h-44 sm:h-52",
      )}
      style={{
        background: `linear-gradient(to top,#000,transparent),linear-gradient(to right,#fff,transparent),hsl(${hue} 100% 50%)`,
      }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
    >
      <PickerThumb left={`${s}%`} top={`${100 - v}%`} />
    </div>
  );
}

function HueStrip({ hue, onChange, thin }: { hue: number; onChange: (h: number) => void; thin?: boolean }) {
  const onPick = useCallback((x: number) => onChange(Math.min(360, x * 360)), [onChange]);
  const { ref, onPointerDown, onPointerMove } = usePointerSurface((x) => onPick(x));
  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Hue"
      aria-valuenow={hue}
      tabIndex={0}
      className={cn(
        "relative w-full touch-none rounded-full border-2 border-ink select-none",
        thin ? "h-2.5" : "mt-2 h-3",
      )}
      style={{ background: HUE_RAINBOW }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
    >
      <span
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-paper shadow-[0_0_0_2px_var(--ink)]",
          thin ? "size-3 bg-[var(--ink)]" : "size-4",
        )}
        style={{ left: `${(hue / 360) * 100}%` }}
        aria-hidden
      />
    </div>
  );
}

function ChannelInput({
  label,
  value,
  onChange,
  compact,
}: {
  label: string;
  value: number;
  onChange: (n: number) => void;
  compact?: boolean;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-0.5">
      <span className="font-mono text-[9px] font-bold text-ink-3">{label}</span>
      <input
        type="number"
        min={0}
        max={255}
        value={value}
        onChange={(e) => {
          const n = Number(e.target.value);
          if (Number.isFinite(n)) onChange(clamp255(n));
        }}
        className={cn(
          "field w-full px-1 text-center font-mono tabular-nums",
          compact ? "h-8 text-[12px]" : "h-9 text-[13px]",
        )}
      />
    </label>
  );
}

function ColorPickerPopover({
  open,
  onOpenChange,
  fill,
  hsv,
  rgba,
  setHsv,
  setRgbChannel,
  onPickScreen,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  fill: string;
  hsv: ReturnType<typeof rgbToHsv>;
  rgba: Rgba;
  setHsv: (patch: Partial<ReturnType<typeof rgbToHsv>>) => void;
  setRgbChannel: (key: "r" | "g" | "b", n: number) => void;
  onPickScreen: () => void;
}) {
  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      <Popover.Trigger asChild>
        <button
          type="button"
          aria-label="Open color picker"
          aria-expanded={open}
          className="size-11 shrink-0 overflow-hidden rounded-[6px] border-2 border-ink p-0.5 hover:ring-2 hover:ring-ink hover:ring-offset-2 hover:ring-offset-paper"
          style={{ backgroundColor: CHECKER, backgroundSize: "8px 8px" }}
        >
          <span className="block size-full rounded-[4px] border border-line-soft" style={{ background: fill }} />
        </button>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          side="bottom"
          sideOffset={8}
          collisionPadding={12}
          className="anim-pop z-[100] w-[min(calc(100vw-2rem),296px)] rounded-[10px] border-2 border-ink bg-surface-2 p-3 shadow-hard"
          onCloseAutoFocus={(e) => e.preventDefault()}
        >
          <SvPlane compact hue={hsv.h} s={hsv.s} v={hsv.v} onChange={(s, v) => setHsv({ s, v })} />
          <div className="mt-2.5 flex items-center gap-2">
            <button
              type="button"
              title="Pick from screen"
              onClick={onPickScreen}
              className="grid size-9 shrink-0 place-items-center rounded-[6px] border-2 border-ink bg-paper hover:bg-hover"
            >
              <Pipette className="size-4" aria-hidden />
            </button>
            <span
              className="size-9 shrink-0 rounded-full border-2 border-ink"
              style={{ backgroundColor: CHECKER, backgroundSize: "6px 6px" }}
              aria-hidden
            >
              <span className="block size-full rounded-full" style={{ background: fill }} />
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <HueStrip thin hue={hsv.h} onChange={(h) => setHsv({ h })} />
            </div>
          </div>
          <div className="mt-2.5 flex gap-1.5">
            <ChannelInput compact label="R" value={rgba.r} onChange={(n) => setRgbChannel("r", n)} />
            <ChannelInput compact label="G" value={rgba.g} onChange={(n) => setRgbChannel("g", n)} />
            <ChannelInput compact label="B" value={rgba.b} onChange={(n) => setRgbChannel("b", n)} />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

function GradientSlider({
  label,
  value,
  onChange,
  min,
  max,
  format,
  track,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  format: (v: number) => string;
  track: string;
}) {
  const pct = max === min ? 0 : ((value - min) / (max - min)) * 100;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between">
        <span className="text-[12px] font-bold">{label}</span>
        <span className="font-mono text-[11.5px] font-bold">{format(value)}</span>
      </div>
      <div className="relative h-7 rounded-[5px] border-2 border-ink p-0.5" style={{ background: track }}>
        <input
          type="range"
          min={min}
          max={max}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="relative z-10 h-full w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:size-4 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-2 [&::-webkit-slider-thumb]:border-paper [&::-webkit-slider-thumb]:bg-[var(--ink)] [&::-webkit-slider-thumb]:shadow-[0_0_0_2px_var(--ink)]"
          style={
            {
              background: `linear-gradient(to right,transparent ${pct}%,var(--paper) ${pct}%)`,
            } as CSSProperties
          }
        />
      </div>
    </div>
  );
}

function CopyFormat({ label, value }: { label: string; value: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(value)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } else toast.error("Clipboard blocked.");
  };
  return (
    <div className="flex items-center gap-2 border-b border-line-soft py-2 last:border-b-0">
      <span className="w-14 shrink-0 font-mono text-[10px] font-bold uppercase text-ink-3">{label}</span>
      <code className="min-w-0 flex-1 truncate font-mono text-[12.5px]">{value}</code>
      <button
        type="button"
        onClick={() => void copy()}
        className="grid size-7 shrink-0 place-items-center rounded-[5px] text-ink-3 hover:bg-hover hover:text-ink"
        aria-label={`Copy ${label}`}
      >
        {copied ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}

function SwatchStrip({ colors, label }: { colors: string[]; label: string }) {
  return (
    <div>
      <p className="label mb-2 text-[9.5px]">{label}</p>
      <div className="flex gap-1" role="list" aria-label={label}>
        {colors.map((c) => (
          <button
            key={c}
            type="button"
            role="listitem"
            title={c}
            className="h-10 min-w-0 flex-1 rounded-[4px] border-2 border-ink"
            style={{ background: c }}
            onClick={() => void copyText(c).then((ok) => ok && toast.success(`Copied ${c}`))}
          />
        ))}
      </div>
    </div>
  );
}

export const ColorPickerTool: ToolComponent = function ColorPickerTool() {
  const [tab, setTab] = useState<Tab>("convert");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [hexInput, setHexInput] = useState(DEFAULT_HEX);
  const [rgba, setRgba] = useState<Rgba>(() => parseHex(DEFAULT_HEX));
  const [hsl, setHsl] = useState<Hsla>(() => rgbToHsl(parseHex(DEFAULT_HEX)));

  const syncFromRgba = useCallback((next: Rgba) => {
    setRgba(next);
    setHsl(rgbToHsl(next));
    setHexInput(rgbaToHex(next, next.a < 1));
  }, []);

  const syncFromHsl = useCallback((next: Hsla) => {
    setHsl(next);
    const rgb = hslToRgb(next);
    setRgba(rgb);
    setHexInput(rgbaToHex(rgb, rgb.a < 1));
  }, []);

  const applyHex = useCallback(
    (raw: string) => {
      try {
        const parsed = parseHex(raw);
        syncFromRgba(parsed);
        setHexInput(rgbaToHex(parsed, parsed.a < 1));
      } catch {
        setHexInput(raw);
      }
    },
    [syncFromRgba],
  );

  const formats = useMemo(() => colorFormats(rgba), [rgba]);
  const hsv = useMemo(() => rgbToHsv(rgba), [rgba]);
  const { tints, shades } = useMemo(() => tintsAndShades(rgba), [rgba]);
  const fill = rgba.a < 1 ? `rgba(${rgba.r},${rgba.g},${rgba.b},${rgba.a})` : formats.hex;

  const setHsv = useCallback(
    (patch: Partial<typeof hsv>) => {
      const next = { ...hsv, ...patch };
      syncFromRgba(hsvToRgb(next, rgba.a));
    },
    [hsv, rgba.a, syncFromRgba],
  );

  const setRgbChannel = useCallback(
    (key: "r" | "g" | "b", n: number) => {
      syncFromRgba({ ...rgba, [key]: clamp255(n) });
    },
    [rgba, syncFromRgba],
  );

  const pickScreen = async () => {
    setPickerOpen(false);
    const EyeDropper = (window as unknown as { EyeDropper?: new () => { open: () => Promise<{ sRGBHex: string }> } }).EyeDropper;
    if (!EyeDropper) {
      toast.error("Eyedropper needs Chrome or Edge.");
      return;
    }
    try {
      const { sRGBHex } = await new EyeDropper().open();
      applyHex(sRGBHex);
    } catch {
      /* cancelled */
    }
  };

  const status = `${formats.hex} · ${formats.rgb} · ${formats.hsl}`;

  return (
    <ToolFrame status={status} tone="ok">
      <PaneBar>
        <PaneTabs
          label="Color picker views"
          value={tab}
          onChange={setTab}
          tabs={[
            { value: "convert", label: "Convert" },
            { value: "harmonies", label: "Harmonies" },
            { value: "scale", label: "Scale" },
            { value: "palette", label: "Palette generator" },
          ]}
        />
      </PaneBar>

      {tab === "convert" ? (
        <div className="grid min-h-[420px] flex-1 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="border-b-2 border-ink p-4 lg:border-b-0 lg:border-e-2">
            <button
              type="button"
              onClick={() => setPickerOpen(true)}
              className="relative flex h-40 w-full items-end overflow-hidden rounded-[6px] border-2 border-ink p-3 text-start sm:h-48 hover:ring-2 hover:ring-ink hover:ring-offset-2 hover:ring-offset-paper"
              style={{ backgroundColor: CHECKER, backgroundSize: "12px 12px", backgroundPosition: "0 0,6px 6px" }}
              aria-label="Open color picker"
            >
              <span className="absolute inset-0" style={{ background: fill }} aria-hidden />
              <span className="relative rounded-[4px] border-2 border-ink bg-paper/90 px-2 py-0.5 font-mono text-[13px] font-bold backdrop-blur-sm">
                {formats.hex}
              </span>
            </button>
            <div className="relative mt-3 flex gap-2">
              <ColorPickerPopover
                open={pickerOpen}
                onOpenChange={setPickerOpen}
                fill={fill}
                hsv={hsv}
                rgba={rgba}
                setHsv={setHsv}
                setRgbChannel={setRgbChannel}
                onPickScreen={() => void pickScreen()}
              />
              <input
                value={hexInput}
                onChange={(e) => applyHex(e.target.value)}
                onBlur={() => applyHex(hexInput)}
                onFocus={() => setPickerOpen(false)}
                spellCheck={false}
                className="field h-11 min-w-0 flex-1 font-mono text-[14px]"
                aria-label="HEX color"
              />
              <BarButton type="button" onClick={() => void pickScreen()} title="Pick from screen">
                <Pipette aria-hidden />
              </BarButton>
            </div>

            <div className="mt-5 grid max-w-xl gap-4 sm:grid-cols-2">
              <GradientSlider
                label="Hue"
                value={hsl.h}
                onChange={(h) => syncFromHsl({ ...hsl, h })}
                min={0}
                max={360}
                format={(v) => `${v}°`}
                track={HUE_RAINBOW}
              />
              <GradientSlider
                label="Saturation"
                value={hsl.s}
                onChange={(s) => syncFromHsl({ ...hsl, s })}
                min={0}
                max={100}
                format={(v) => `${v}%`}
                track={`linear-gradient(90deg,hsl(${hsl.h} 0% ${hsl.l}%),hsl(${hsl.h} 100% ${hsl.l}%))`}
              />
              <GradientSlider
                label="Lightness"
                value={hsl.l}
                onChange={(l) => syncFromHsl({ ...hsl, l })}
                min={0}
                max={100}
                format={(v) => `${v}%`}
                track={`linear-gradient(90deg,#000,hsl(${hsl.h} ${hsl.s}% 50%),#fff)`}
              />
              <GradientSlider
                label="Alpha"
                value={Math.round(hsl.a * 100)}
                onChange={(a) => syncFromHsl({ ...hsl, a: a / 100 })}
                min={0}
                max={100}
                format={(v) => `${v}%`}
                track={`linear-gradient(90deg,transparent,hsl(${hsl.h} ${hsl.s}% ${hsl.l}%)),${CHECKER}`}
              />
            </div>
          </div>
          <div className="flex flex-col gap-6 p-4">
            <div className="card-flat border-2 border-ink px-3 py-3">
              <p className="label mb-2 text-[10px]">Formats</p>
              <CopyFormat label="HEX" value={formats.hex} />
              <CopyFormat label="RGB" value={formats.rgb} />
              <CopyFormat label="HSL" value={formats.hsl} />
              <CopyFormat label="HSV" value={formats.hsv} />
              <CopyFormat label="OKLCH" value={formats.oklch} />
              <CopyFormat label="CSS var" value={formats.cssVar} />
            </div>
            <SwatchStrip colors={tints} label="Tints" />
            <SwatchStrip colors={shades} label="Shades" />
          </div>
        </div>
      ) : null}

      {tab === "harmonies" ? (
        <div className="grid gap-6 p-6 sm:grid-cols-3">
          {(
            [
              ["Complementary", "complementary"],
              ["Analogous", "analogous"],
              ["Triadic", "triadic"],
            ] as const
          ).map(([title, mode]) => (
            <div key={mode} className="card p-4">
              <p className="label mb-3 text-[10px]">{title}</p>
              <div className="flex gap-2">
                {harmonyColors(hsl.h, hsl.s, hsl.l, hsl.a, mode).map((c) => (
                  <button
                    key={c}
                    type="button"
                    className="h-16 flex-1 rounded-[6px] border-2 border-ink"
                    style={{ background: c }}
                    title={c}
                    onClick={() => applyHex(c)}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {tab === "scale" ? (
        <div className="space-y-8 p-6">
          <SwatchStrip colors={[formats.hex, ...tints]} label="Tint scale" />
          <SwatchStrip colors={[formats.hex, ...shades]} label="Shade scale" />
        </div>
      ) : null}

      {tab === "palette" ? (
        <div className="p-6">
          <p className="mb-4 text-[13px] text-ink-2">Palette from the current hue ({hsl.h}°).</p>
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-8">
            {paletteFromHue(hsl.h).map((c) => (
              <button
                key={c}
                type="button"
                className={cn("aspect-square rounded-[6px] border-2 border-ink", c === formats.hex && "ring-2 ring-ink ring-offset-2")}
                style={{ background: c }}
                title={c}
                onClick={() => applyHex(c)}
              />
            ))}
          </div>
        </div>
      ) : null}
    </ToolFrame>
  );
};