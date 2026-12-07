"use client";

import { Download } from "lucide-react";
import { useCallback, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { downloadBlob } from "@/lib/download";
import { BarButton, Notice, PaneBar, ToolFrame } from "../shared/frame";
import { OptionsPanel, RailSection, useOptions } from "../shared/options";
import type { OptionSpec, ToolProps } from "../types";
import type { AudioOp } from "./media-audio-process";
import { decodeFile, fileToWav, joinBuffers, processAudioBuffer } from "./media-audio-process";

export interface MediaAudioConfig {
  op: AudioOp;
  action: string;
  options?: readonly OptionSpec[];
  multiple?: boolean;
  note?: string;
}

export function mediaAudioTool(config: MediaAudioConfig) {
  const specs = config.options ?? [];
  return function MediaAudioTool({ slug }: ToolProps) {
    const { values, set } = useOptions(specs);
    const [files, setFiles] = useState<File[]>([]);
    const [report, setReport] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const run = useCallback(async () => {
      setError(null);
      setReport(null);
      if (!files.length) {
        setError("Add at least one audio file.");
        return;
      }
      setBusy(true);
      try {
        if (config.op === "join") {
          const bufs = await Promise.all(files.map((f) => decodeFile(f)));
          const joined = await joinBuffers(bufs);
          const { bufferToWav } = await import("./media-audio");
          const bytes = bufferToWav(joined);
          downloadBlob(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), `${slug}.wav`);
          setReport(`Joined ${files.length} clips`);
          return;
        }
        if (config.op === "inspect") {
          const buf = await decodeFile(files[0]!);
          const text = (await processAudioBuffer(buf, "inspect")) as string;
          setReport(text);
          return;
        }
        const bytes = await fileToWav(files[0]!, config.op, values);
        downloadBlob(new Blob([bytes as Uint8Array<ArrayBuffer>], { type: "audio/wav" }), `${slug}.wav`);
        setReport(`${config.action} complete — WAV downloaded`);
      } catch (e) {
        setError(e instanceof Error ? e.message : "Processing failed");
      } finally {
        setBusy(false);
      }
    }, [files, slug, values]);

    return (
      <ToolFrame
        status={error ?? report ?? (files.length ? "ok" : "idle")}
        tone={error ? "error" : busy ? "busy" : report ? "ok" : "idle"}
        rail={
          <RailSection title="Settings">
            <OptionsPanel specs={specs} values={values} onChange={set} />
            {config.note ? <Notice tone="info">{config.note}</Notice> : <Notice tone="info">Output is WAV (browser decode/encode).</Notice>}
          </RailSection>
        }
      >
        <PaneBar actions={<BarButton onClick={() => void run()} disabled={busy}>{busy ? "Working…" : config.action}</BarButton>}>
          <span className="label text-[10px]">{config.action}</span>
        </PaneBar>
        <div className="p-4">
          <Dropzone
            title="Drop audio"
            accept="audio/*"
            multiple={config.multiple}
            onFiles={(f) => setFiles(f)}
          />
        </div>
        {report && config.op === "inspect" ? <pre className="mx-4 mb-4 rounded border-2 border-ink bg-paper p-3 text-xs whitespace-pre-wrap">{report}</pre> : null}
        {report && config.op !== "inspect" ? (
          <div className="flex items-center gap-2 px-4 pb-4 text-sm text-ink-2">
            <Download className="size-4" aria-hidden /> {report}
          </div>
        ) : null}
      </ToolFrame>
    );
  };
}