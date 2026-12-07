"use client";

import { Check, Copy } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "@/components/ui/toast";
import { copyText } from "@/lib/download";
import { PaneTabs, ToolFrame } from "../shared/frame";
import type { ToolComponent } from "../types";
import { harmonyColors, parseHex, rgbToHsl } from "./colors";
import { normalizeHex } from "./gradients";

type Mode = "analogous" | "complementary" | "triadic";

export const PaletteGeneratorTool: ToolComponent = function PaletteGeneratorTool() {
  const [hex, setHex] = useState("#7c3aed");
  const [mode, setMode] = useState<Mode>("analogous");
  const [copied, setCopied] = useState<string | null>(null);

  const colors = useMemo(() => {
    try {
      const rgba = parseHex(hex);
      const { h, s, l, a } = rgbToHsl(rgba);
      return harmonyColors(h, s, l, a, mode);
    } catch {
      return ["#000000"];
    }
  }, [hex, mode]);

  const copy = async (c: string) => {
    if (await copyText(c)) {
      setCopied(c);
      window.setTimeout(() => setCopied(null), 1200);
      toast.success(`Copied ${c}`);
    }
  };

  return (
    <ToolFrame status={colors.join(" · ")} tone="ok">
      <div className="border-b-2 border-ink px-2">
        <PaneTabs
          label="Harmony type"
          value={mode}
          onChange={setMode}
          tabs={[
            { value: "analogous", label: "Analogous" },
            { value: "complementary", label: "Complementary" },
            { value: "triadic", label: "Triadic" },
          ]}
        />
      </div>
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <input type="color" value={normalizeHex(hex)} onChange={(e) => setHex(e.target.value)} className="size-12 rounded-[6px] border-2 border-ink" aria-label="Base color" />
          <input
            value={hex}
            onChange={(e) => setHex(e.target.value)}
            onBlur={() => setHex(normalizeHex(hex))}
            className="field h-11 min-w-[8rem] flex-1 font-mono text-[14px]"
            spellCheck={false}
          />
        </div>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {colors.map((c) => (
            <li key={c}>
              <button
                type="button"
                onClick={() => void copy(c)}
                className="flex w-full items-center gap-3 rounded-[8px] border-2 border-ink p-2 text-left hover:bg-hover"
              >
                <span className="size-14 shrink-0 rounded-[6px] border-2 border-ink" style={{ background: c }} aria-hidden />
                <span className="font-mono text-[13px] font-bold">{c}</span>
                {copied === c ? <Check className="ms-auto size-4" aria-hidden /> : <Copy className="ms-auto size-4 text-ink-3" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </ToolFrame>
  );
};