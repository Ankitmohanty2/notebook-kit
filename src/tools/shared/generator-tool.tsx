"use client";

import { Check, Copy, Download, RefreshCw, RotateCcw } from "lucide-react";
import { useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { copyText, downloadText } from "@/lib/download";
import { useIsClient } from "@/lib/use-is-client";
import { cn, formatNumber } from "@/lib/utils";
import type { OptionSpec, OptionValues, ToolProps } from "../types";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "./frame";
import { OptionsPanel, RailSection, useOptions } from "./options";
import { useComputed } from "./use-computed";

export interface Generated {
  items: string[];
  /** Entropy of each item, in bits, when it is meaningful. */
  bits?: number;
}

export interface GeneratorConfig<O extends OptionValues = OptionValues> {
  generate: (options: O) => Generated | Promise<Generated>;
  options: readonly OptionSpec[];
  /** Plural noun for the status bar, e.g. "passwords". */
  noun: string;
  /** "list" shows one copyable row per item; "text" shows a single block. */
  layout?: "list" | "text";
  output?: { extension: string; mime: string };
  note?: ReactNode;
}

const STRENGTH = [
  { min: 0, label: "Weak", className: "bg-danger" },
  { min: 40, label: "Fair", className: "bg-warning" },
  { min: 60, label: "Strong", className: "bg-success" },
  { min: 80, label: "Very strong", className: "bg-success" },
];

function StrengthMeter({ bits }: { bits: number }) {
  const level = STRENGTH.findLastIndex((s) => bits >= s.min);
  const s = STRENGTH[level];
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between text-[12px]">
        <span className="font-bold">{s.label}</span>
        <span className="font-mono text-ink-3">≈ {Math.floor(bits)} bits of entropy</span>
      </div>
      <div className="grid grid-cols-4 gap-1" aria-hidden="true">
        {STRENGTH.map((_, i) => (
          <span key={i} className={cn("h-1.5 rounded-full", i <= level ? s.className : "bg-line-soft")} />
        ))}
      </div>
    </div>
  );
}

function CopyRow({ value, index, noun }: { value: string; index: number; noun: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(value)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } else toast.error("Clipboard access was blocked by the browser.");
  };
  return (
    <li className="group flex items-center gap-3 border-b-2 border-line-soft px-3 py-2 last:border-b-0">
      <span className="w-6 shrink-0 text-end font-mono text-[11px] text-ink-4">{index + 1}</span>
      <code className="min-w-0 flex-1 font-mono text-[14px] break-all select-all">{value}</code>
      <BarButton onClick={() => void copy()} aria-label={`Copy ${noun.replace(/s$/, "")} ${index + 1}`}>
        {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
        <span className="hidden sm:inline">{copied ? "Copied" : "Copy"}</span>
      </BarButton>
    </li>
  );
}

/** Builds a tool that generates random values from options alone, with no input. */
export function generatorTool<O extends OptionValues = OptionValues>(config: GeneratorConfig<O>) {
  function GeneratorTool({ slug }: ToolProps) {
    const { values, set, reset } = useOptions<O>(config.options);
    const [round, setRound] = useState(0);
    // Values are random, so they are only produced in the browser, never during server rendering.
    const isClient = useIsClient();
    const result = useComputed(isClient ? () => config.generate(values) : null, [isClient, values, round]);
    const items = result.state === "ok" ? result.value.items : [];
    const text = items.join(config.layout === "text" ? "" : "\n");

    const copyAll = async () => {
      if (await copyText(text)) toast.success("Copied to clipboard");
      else toast.error("Clipboard access was blocked by the browser.");
    };
    const ext = config.output?.extension ?? "txt";

    const status =
      result.state === "error"
        ? result.error
        : result.state === "ok"
          ? `Generated ${formatNumber(items.length)} ${items.length === 1 ? config.noun.replace(/s$/, "") : config.noun} with your browser's secure random generator`
          : "Generating…";
    const tone = result.state === "error" ? "error" : result.state === "ok" ? "ok" : "busy";

    const rail = (
      <>
        {result.state === "ok" && result.value.bits !== undefined ? (
          <RailSection title="Strength">
            <StrengthMeter bits={result.value.bits} />
          </RailSection>
        ) : null}
        <OptionsPanel specs={config.options} values={values} onChange={set} />
        <RailSection title="Reset">
          <BarButton onClick={reset} className="self-start border-2 border-line-mid">
            <RotateCcw aria-hidden="true" /> Restore defaults
          </BarButton>
        </RailSection>
        {config.note ? (
          <RailSection title="About">
            <div className="text-[12px] text-ink-2">{config.note}</div>
          </RailSection>
        ) : null}
      </>
    );

    return (
      <ToolFrame rail={rail} status={status} tone={tone}>
        <section aria-label="Result" className="flex min-h-0 flex-1 flex-col">
          <PaneBar
            actions={
              <>
                <BarButton onClick={() => setRound((r) => r + 1)} disabled={result.state === "busy"}>
                  <RefreshCw aria-hidden="true" /> Generate again
                </BarButton>
                <BarButton onClick={() => void copyAll()} disabled={!items.length}>
                  <Copy aria-hidden="true" /> Copy{items.length > 1 ? " all" : ""}
                </BarButton>
                <BarButton onClick={() => downloadText(text, `${slug}.${ext}`, config.output?.mime)} disabled={!items.length}>
                  <Download aria-hidden="true" /> .{ext}
                </BarButton>
              </>
            }
          >
            <PaneTitle>Result</PaneTitle>
          </PaneBar>
          {result.state === "error" ? (
            <div className="p-3">
              <Notice tone="error">{result.error}</Notice>
            </div>
          ) : config.layout === "text" ? (
            <textarea
              value={text}
              readOnly
              aria-label="Generated text"
              className="scrollbar-thin min-h-[220px] w-full flex-1 resize-none bg-paper p-4 text-[14px] leading-relaxed whitespace-pre-wrap outline-none"
            />
          ) : (
            <ol aria-label={config.noun} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto bg-paper">
              {items.map((v, i) => (
                <CopyRow key={`${round}-${i}`} value={v} index={i} noun={config.noun} />
              ))}
            </ol>
          )}
        </section>
      </ToolFrame>
    );
  }
  return GeneratorTool;
}
