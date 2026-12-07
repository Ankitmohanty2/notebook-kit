"use client";

import { useCallback, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/download";
import { insightTool } from "../shared/insight-tool";
import { textTool } from "../shared/text-tool";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { runImage } from "../images/run";
import type { ToolComponent, ToolProps } from "../types";
import { createZip, extractZip, hexDump, listZip } from "./archive";
import {
  batchRenamePlan,
  compareFiles,
  duplicateNames,
  fileInspector,
  fileTypeDetect,
  folderSummary,
  sizeBreakdown,
} from "./inspect";

function MultiFileTool({
  slug,
  multiple,
  accept,
  onRun,
}: {
  slug: string;
  multiple: boolean;
  accept: string;
  onRun: (files: { name: string; bytes: Uint8Array; size: number }[]) => Promise<void> | void;
}) {
  const [files, setFiles] = useState<{ name: string; bytes: Uint8Array; size: number }[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [out, setOut] = useState("");
  const add = async (list: File[]) => {
    const next = await Promise.all(
      list.map(async (f) => ({ name: f.name, bytes: new Uint8Array(await f.arrayBuffer()), size: f.size })),
    );
    setFiles((prev) => (multiple ? [...prev, ...next] : next.slice(0, 1)));
    setError(null);
  };
  const go = async () => {
    setBusy(true);
    setError(null);
    try {
      await onRun(files);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };
  return (
    <ToolFrame
      status={files.length ? `${files.length} file(s)` : "Add files"}
      tone={busy ? "busy" : "idle"}
      rail={
        <div className="px-3 py-2">
          <Button variant="primary" disabled={!files.length || busy} onClick={() => void go()}>
            Run
          </Button>
        </div>
      }
    >
      {!files.length ? (
        <div className="flex flex-1 items-center justify-center p-8">
          <Dropzone title="Drop files" accept={accept} multiple={multiple} onFiles={(fs) => void add(fs)} onReject={setError}>
            {error ? <Notice tone="error">{error}</Notice> : null}
          </Dropzone>
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <PaneBar actions={<BarButton onClick={() => setFiles([])}>Clear</BarButton>}>
            <PaneTitle>{slug}</PaneTitle>
          </PaneBar>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <ul className="scrollbar-thin flex-1 overflow-auto p-4 text-[13px]">
            {files.map((f) => (
              <li key={f.name} className="font-mono">
                {f.name}
              </li>
            ))}
          </ul>
          {out ? <pre className="border-t-2 border-line-soft p-4 font-mono text-[12px]">{out}</pre> : null}
        </div>
      )}
    </ToolFrame>
  );
}

function multi(accept: string, multiple: boolean, run: Parameters<typeof MultiFileTool>[0]["onRun"]): ToolComponent {
  function MultiFileToolRoute({ slug }: ToolProps) {
    return <MultiFileTool slug={slug} accept={accept} multiple={multiple} onRun={run} />;
  }
  MultiFileToolRoute.displayName = "MultiFileToolRoute";
  return MultiFileToolRoute;
}

export const FILES_TOOLS: Record<string, ToolComponent> = {
  "zip-create": multi("*/*", true, async (files) => {
    downloadBlob(new Blob([createZip(files) as Uint8Array<ArrayBuffer>]), "archive.zip");
  }),
  "zip-tool": multi(".zip,application/zip", false, async (files) => {
    const entries = extractZip(files[0].bytes);
    const names = Object.keys(entries);
    if (names.length === 1) {
      const name = names[0];
      downloadBlob(new Blob([entries[name] as Uint8Array<ArrayBuffer>]), name);
      return;
    }
    const zip = createZip(names.map((name) => ({ name, bytes: entries[name] })));
    downloadBlob(new Blob([zip as Uint8Array<ArrayBuffer>]), "extracted.zip");
  }),
  "zip-browser": multi(".zip,application/zip", false, async (files) => {
    const names = listZip(files[0].bytes);
    const preview = names.slice(0, 30).join("\n");
    alert(`ZIP contains ${names.length} entries:\n${preview}`);
  }),
  "hex-viewer": multi("*/*", false, async (files) => {
    const text = hexDump(files[0].bytes);
    downloadBlob(new Blob([text], { type: "text/plain" }), `${files[0].name}.hex.txt`);
  }),
  "file-inspector": multi("*/*", false, async () => {}),
  "file-compare": multi("*/*", false, async (files) => {
    if (files.length < 2) throw new Error("Add two files.");
    const msg = await compareFiles(files[0].bytes, files[1].bytes);
    alert(msg);
  }),
  "file-type-detector": multi("*/*", false, async (files) => {
    alert(fileTypeDetect(files[0].bytes, files[0].name));
  }),
  "file-size-analyzer": multi("*/*", true, async (files) => {
    alert(sizeBreakdown(files));
  }),
  "folder-inspector": multi("*/*", true, async (files) => {
    alert(folderSummary(files));
  }),
  "batch-rename": textTool({
    run: (names, o) => batchRenamePlan(names.split(/\r?\n/).filter(Boolean), String(o.pattern)),
    options: [{ type: "text", key: "pattern", label: "Pattern", default: "{name}-{nn}" }],
    sample: "holiday.jpg\nscan.png",
    inputLabel: "File names (one per line)",
  }),
  "duplicate-files": textTool({
    run: (t) => duplicateNames(t.split(/\r?\n/).filter(Boolean)),
    sample: "a.txt\nb.txt\na.txt",
    inputLabel: "File names",
  }),
  "batch-images": multi("image/*", true, async (files) => {
    const packed: { name: string; bytes: Uint8Array }[] = [];
    for (const f of files) {
      const out = await runImage(f.bytes, f.name, "compress", { maxSide: 1600, quality: 0.8 });
      packed.push({ name: out.name, bytes: out.bytes });
    }
    downloadBlob(new Blob([createZip(packed) as Uint8Array<ArrayBuffer>]), "images.zip");
  }),
};

FILES_TOOLS["file-inspector"] = multi("*/*", false, async (files) => {
  const info = await fileInspector(files[0].bytes, files[0].name);
  alert([...(info.rows ?? []).map((r) => `${r.label}: ${r.value}`), info.summary].join("\n"));
});