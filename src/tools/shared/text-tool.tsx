"use client";

import { ArrowLeftRight, Copy, Download, Eraser, FileUp, RefreshCw, Sparkles } from "lucide-react";
import { useDeferredValue, useRef, useState, type ReactNode } from "react";
import { toast } from "@/components/ui/toast";
import { copyText, downloadText } from "@/lib/download";
import { cn, errorMessage, formatNumber } from "@/lib/utils";
import type { OptionSpec, OptionValues, ToolProps } from "../types";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "./frame";
import { OptionsPanel, RailSection, useOptions } from "./options";
import { readTextFile } from "./read-text";
import { useComputed } from "./use-computed";
import { useHandoff } from "./use-tool-input";

export interface TextToolConfig<O extends OptionValues = OptionValues> {
  run: (input: string, options: O) => string | Promise<string>;
  options?: readonly OptionSpec[];
  sample?: string;
  placeholder?: string;
  inputLabel?: string;
  outputLabel?: string;
  /** File extension and MIME type for the download button. */
  output?: { extension: string; mime: string };
  /** `accept` for the open-file picker. */
  accept?: string;
  /** Extra read-only view of the output below the text, e.g. an HTML preview. */
  renderExtra?: (output: string, options: O) => ReactNode;
  /** Wrap long lines in the panes (default true). */
  wrap?: boolean;
  /** Shown in the settings rail under "About". */
  note?: ReactNode;
  /** Adds a button that runs the transform again (for random transforms). */
  rerunLabel?: string;
}

const lineCount = (s: string) => (s ? s.split("\n").length : 0);

/** Builds a two-pane input → output tool around a pure string transform. */
export function textTool<O extends OptionValues = OptionValues>(config: TextToolConfig<O>) {
  const specs = config.options ?? [];
  function TextTool({ slug }: ToolProps) {
    const [input, setInput] = useState("");
    const { values, set } = useOptions<O>(specs);
    const deferred = useDeferredValue(input);
    const fileRef = useRef<HTMLInputElement>(null);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [round, setRound] = useState(0);

    // `round` forces a fresh run for random transforms.
    const result = useComputed(deferred ? () => config.run(deferred, values) : null, [deferred, values, round]);
    const [lastOutput, setLastOutput] = useState("");
    if (result.state === "ok" && result.value !== lastOutput) setLastOutput(result.value);
    if (result.state === "idle" && lastOutput) setLastOutput("");
    // Keep showing the previous output while an async run is in flight.
    const output = result.state === "ok" ? result.value : result.state === "busy" ? lastOutput : "";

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

    const copy = async () => {
      if (await copyText(output)) toast.success("Copied to clipboard");
      else toast.error("Clipboard access was blocked by the browser.");
    };
    const ext = config.output?.extension ?? "txt";
    const download = () => downloadText(output, `${slug}.${ext}`, config.output?.mime);

    const status = loadError
      ? loadError
      : {
          idle: "Paste, type or open a file",
          busy: "Working…",
          ok: `${formatNumber(input.length)} characters in · ${formatNumber(output.length)} out`,
          error: result.state === "error" ? result.error : "",
        }[result.state];
    const tone = loadError || result.state === "error" ? "error" : result.state === "busy" ? "busy" : result.state === "ok" ? "ok" : "idle";

    const rail = (
      <>
        {specs.length ? <OptionsPanel specs={specs} values={values} onChange={set} /> : null}
        <RailSection title="Document">
          <dl className="grid grid-cols-2 gap-2 font-mono text-[11.5px]">
            <dt className="text-ink-3">Input lines</dt>
            <dd className="text-end font-bold">{formatNumber(lineCount(input))}</dd>
            <dt className="text-ink-3">Output lines</dt>
            <dd className="text-end font-bold">{formatNumber(lineCount(output))}</dd>
          </dl>
        </RailSection>
        {config.note ? (
          <RailSection title="About">
            <div className="text-[12px] text-ink-2">{config.note}</div>
          </RailSection>
        ) : null}
      </>
    );

    const paneClass = cn(
      "scrollbar-thin min-h-[220px] w-full flex-1 resize-none bg-field p-3 font-mono text-[13px] leading-relaxed outline-none focus-visible:bg-surface",
      config.wrap === false ? "whitespace-pre" : "whitespace-pre-wrap",
    );

    return (
      <ToolFrame rail={rail} status={status} tone={tone}>
        <div className="grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)_minmax(0,1fr)] md:grid-cols-2 md:grid-rows-1">
          <section aria-label={config.inputLabel ?? "Input"} className="flex min-h-0 flex-col md:border-e-2 md:border-ink">
            <PaneBar
              actions={
                <>
                  <input
                    ref={fileRef}
                    type="file"
                    hidden
                    accept={config.accept ?? ".txt,.md,.csv,.json,.xml,.yaml,.yml,.html,.css,.js,.ts,.sql,.log,text/*"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) void load(f);
                      e.target.value = "";
                    }}
                  />
                  <BarButton onClick={() => fileRef.current?.click()}>
                    <FileUp aria-hidden="true" /> Open
                  </BarButton>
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
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={config.placeholder ?? "Paste or type text here, or open a file"}
              spellCheck={false}
              aria-label={config.inputLabel ?? "Input"}
              className={paneClass}
            />
          </section>
          <section aria-label={config.outputLabel ?? "Output"} className="flex min-h-0 flex-col border-t-2 border-ink md:border-t-0">
            <PaneBar
              actions={
                <>
                  {config.rerunLabel ? (
                    <BarButton onClick={() => setRound((r) => r + 1)} disabled={!input}>
                      <RefreshCw aria-hidden="true" /> {config.rerunLabel}
                    </BarButton>
                  ) : null}
                  <BarButton onClick={() => setInput(output)} disabled={!output} title="Use the output as the new input">
                    <ArrowLeftRight aria-hidden="true" /> Reuse
                  </BarButton>
                  <BarButton onClick={() => void copy()} disabled={!output}>
                    <Copy aria-hidden="true" /> Copy
                  </BarButton>
                  <BarButton onClick={download} disabled={!output}>
                    <Download aria-hidden="true" /> .{ext}
                  </BarButton>
                </>
              }
            >
              <PaneTitle>{config.outputLabel ?? "Output"}</PaneTitle>
            </PaneBar>
            {result.state === "error" ? (
              <div className="p-3">
                <Notice tone="error">{result.error}</Notice>
              </div>
            ) : null}
            <textarea
              value={output}
              readOnly
              spellCheck={false}
              aria-label={config.outputLabel ?? "Output"}
              placeholder="Output appears here as you type"
              className={cn(paneClass, "bg-paper")}
            />
            {output && config.renderExtra ? (
              <div className="scrollbar-thin max-h-[45%] overflow-auto border-t-2 border-ink">{config.renderExtra(output, values)}</div>
            ) : null}
          </section>
        </div>
      </ToolFrame>
    );
  }
  return TextTool;
}
