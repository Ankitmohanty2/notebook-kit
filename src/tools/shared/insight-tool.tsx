"use client";

import { Check, Copy, Eraser, FileUp, Sparkles } from "lucide-react";
import { useDeferredValue, useMemo, useRef, useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { copyText } from "@/lib/download";
import { cn, errorMessage, formatNumber } from "@/lib/utils";
import { ToolError, type OptionSpec, type OptionValues, type ToolProps } from "../types";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "./frame";
import { OptionsPanel, useOptions } from "./options";
import { readTextFile } from "./read-text";
import { useHandoff } from "./use-tool-input";

export interface Insight {
  /** Big number tiles. */
  metrics?: { label: string; value: string | number; hint?: string }[];
  /** Labelled values, each with its own copy button. */
  rows?: { label: string; value: string; mono?: boolean }[];
  table?: { caption: string; columns: string[]; rows: (string | number)[][] };
  /** Shown when there is nothing to list, e.g. "No duplicates found". */
  empty?: string;
  /** Free-form extra content. */
  extra?: ReactNode;
  /** Status bar message. */
  summary?: string;
}

export interface InsightToolConfig<O extends OptionValues = OptionValues> {
  run: (input: string, options: O) => Insight;
  options?: readonly OptionSpec[];
  sample?: string;
  placeholder?: string;
  inputLabel?: string;
  resultsLabel?: string;
  /** Single-line input instead of a textarea (e.g. a URL or number). */
  singleLine?: boolean;
  /** Run even when the input is empty (e.g. tools whose input is only options). */
  allowEmpty?: boolean;
}

function CopyRow({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    if (await copyText(value)) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1200);
    } else toast.error("Clipboard access was blocked by the browser.");
  };
  return (
    <li className="group flex items-start gap-3 border-b-2 border-line-soft px-4 py-2.5 last:border-b-0">
      <span className="w-28 shrink-0 pt-0.5 text-[11.5px] font-bold text-ink-3">{label}</span>
      <span className={cn("min-w-0 flex-1 text-[14px] break-words", mono && "font-mono text-[12.5px] break-all")}>{value}</span>
      <button
        type="button"
        onClick={() => void copy()}
        aria-label={`Copy ${label}`}
        className="grid size-7 shrink-0 place-items-center rounded-[5px] text-ink-3 hover:bg-hover hover:text-ink"
      >
        {copied ? <Check className="size-3.5" aria-hidden="true" /> : <Copy className="size-3.5" aria-hidden="true" />}
      </button>
    </li>
  );
}

export function InsightView({ insight }: { insight: Insight }) {
  const empty = !insight.metrics?.length && !insight.rows?.length && !insight.table?.rows.length && !insight.extra;
  return (
    <div className="flex flex-col">
      {insight.metrics?.length ? (
        <dl className="grid grid-cols-2 gap-px border-b-2 border-ink bg-line-soft sm:grid-cols-3">
          {insight.metrics.map((m) => (
            <div key={m.label} className="bg-paper px-4 py-3">
              <dt className="label text-[9.5px]">{m.label}</dt>
              <dd className="mt-0.5 font-mono text-[22px] leading-tight font-semibold break-words">
                {typeof m.value === "number" ? formatNumber(m.value) : m.value}
              </dd>
              {m.hint ? <dd className="text-[11px] text-ink-3">{m.hint}</dd> : null}
            </div>
          ))}
        </dl>
      ) : null}
      {insight.rows?.length ? (
        <ul>
          {insight.rows.map((r) => (
            <CopyRow key={r.label} {...r} />
          ))}
        </ul>
      ) : null}
      {insight.table && insight.table.rows.length ? (
        <div className="overflow-x-auto p-4">
          <table className="w-full border-2 border-ink text-[13px]">
            <caption className="label mb-2 text-start text-[10px]">{insight.table.caption}</caption>
            <thead className="bg-surface-2">
              <tr>
                {insight.table.columns.map((c) => (
                  <th key={c} scope="col" className="border-b-2 border-ink px-3 py-1.5 text-start font-bold">
                    {c}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {insight.table.rows.map((row, i) => (
                <tr key={i} className="border-b border-line-soft last:border-b-0">
                  {row.map((cell, j) => (
                    <td key={j} className={cn("px-3 py-1.5", typeof cell === "number" && "text-end font-mono")}>
                      {typeof cell === "number" ? formatNumber(cell) : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {insight.extra}
      {empty && insight.empty ? <p className="p-4 text-[13px] text-ink-2">{insight.empty}</p> : null}
    </div>
  );
}

type Result = { ok: true; insight: Insight } | { ok: false; error: string };

/** Builds a tool that reads text and shows computed results (counts, variants, lookups). */
export function insightTool<O extends OptionValues = OptionValues>(config: InsightToolConfig<O>) {
  const specs = config.options ?? [];
  function InsightTool({ slug }: ToolProps) {
    const [input, setInput] = useState("");
    const deferred = useDeferredValue(input);
    const { values, set } = useOptions<O>(specs);
    const fileRef = useRef<HTMLInputElement>(null);
    const [loadError, setLoadError] = useState<string | null>(null);

    const result = useMemo<Result | null>(() => {
      if (!deferred && !config.allowEmpty) return null;
      try {
        return { ok: true, insight: config.run(deferred, values) };
      } catch (e) {
        return { ok: false, error: e instanceof ToolError ? e.message : `Couldn’t process this input: ${errorMessage(e)}` };
      }
    }, [deferred, values]);

    const load = async (file: File) => {
      try {
        setInput(await readTextFile(file));
        setLoadError(null);
      } catch (e) {
        setLoadError(errorMessage(e));
      }
    };
    useHandoff(slug, ({ files, text }) => {
      if (text) setInput(text);
      else if (files[0]) void load(files[0]);
    });

    const status = loadError ?? (result === null ? "Paste, type or open a file" : result.ok ? (result.insight.summary ?? "Done") : result.error);
    const tone = loadError || (result && !result.ok) ? "error" : result ? "ok" : "idle";

    const inputClass =
      "w-full bg-field p-3 font-mono text-[13px] leading-relaxed outline-none focus-visible:bg-surface";

    return (
      <ToolFrame
        status={status}
        tone={tone}
        rail={specs.length ? <OptionsPanel specs={specs} values={values} onChange={set} /> : undefined}
      >
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1.2fr)] md:grid-cols-2 md:grid-rows-1">
          <section aria-label={config.inputLabel ?? "Input"} className="flex min-h-0 flex-col md:border-e-2 md:border-ink">
            <PaneBar
              actions={
                <>
                  {!config.singleLine ? (
                    <>
                      <input
                        ref={fileRef}
                        type="file"
                        hidden
                        accept=".txt,.md,.csv,.json,.html,.log,text/*"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void load(f);
                          e.target.value = "";
                        }}
                      />
                      <BarButton onClick={() => fileRef.current?.click()}>
                        <FileUp aria-hidden="true" /> Open
                      </BarButton>
                    </>
                  ) : null}
                  {config.sample ? (
                    <BarButton onClick={() => setInput(config.sample!)}>
                      <Sparkles aria-hidden="true" /> Sample
                    </BarButton>
                  ) : null}
                  <BarButton onClick={() => setInput("")} disabled={!input}>
                    <Eraser aria-hidden="true" /> Clear
                  </BarButton>
                </>
              }
            >
              <PaneTitle>{config.inputLabel ?? "Input"}</PaneTitle>
            </PaneBar>
            {config.singleLine ? (
              <div className="p-3">
                <input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder={config.placeholder}
                  aria-label={config.inputLabel ?? "Input"}
                  spellCheck={false}
                  className={cn("field h-11", inputClass)}
                />
              </div>
            ) : (
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={config.placeholder ?? "Paste or type text here, or open a file"}
                aria-label={config.inputLabel ?? "Input"}
                spellCheck={false}
                className={cn("scrollbar-thin min-h-[200px] flex-1 resize-none whitespace-pre-wrap", inputClass)}
              />
            )}
          </section>
          <section aria-label={config.resultsLabel ?? "Results"} className="flex min-h-0 flex-col border-t-2 border-ink md:border-t-0">
            <PaneBar>
              <PaneTitle>{config.resultsLabel ?? "Results"}</PaneTitle>
            </PaneBar>
            <div className="scrollbar-thin min-h-0 flex-1 overflow-y-auto">
              {result === null ? (
                <p className="p-4 text-[13px] text-ink-3">Results appear here as you type.</p>
              ) : result.ok ? (
                <InsightView insight={result.insight} />
              ) : (
                <div className="p-3">
                  <Notice tone="error">{result.error}</Notice>
                </div>
              )}
            </div>
          </section>
        </div>
      </ToolFrame>
    );
  }
  return InsightTool;
}
