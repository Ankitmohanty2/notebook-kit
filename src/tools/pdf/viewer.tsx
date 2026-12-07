"use client";

import { X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { detectFile } from "@/lib/files/detect";
import { formatBytes } from "@/lib/utils";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { useHandoff } from "../shared/use-tool-input";
import type { ToolProps } from "../types";

/** Opens a local PDF in the browser's own viewer, which provides zoom, search and printing. */
export function PdfViewer({ slug }: ToolProps) {
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);
  const url = useMemo(() => (file ? URL.createObjectURL(new Blob([file], { type: "application/pdf" })) : null), [file]);
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  const open = async (f: File) => {
    const d = await detectFile(f);
    if (d.kind !== "pdf") {
      setError(`${f.name} is ${d.kind === "unknown" ? "an unrecognised file type" : `detected as ${d.label}`}, not a PDF.`);
      return;
    }
    setError(null);
    setFile(f);
  };
  useHandoff(slug, ({ files }) => files[0] && void open(files[0]));

  return (
    <ToolFrame status={file ? `${file.name} · ${formatBytes(file.size)}` : "Open a PDF to read it"} tone={file ? "ok" : "idle"}>
      {file && url ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <PaneBar
            actions={
              <BarButton onClick={() => setFile(null)}>
                <X aria-hidden="true" /> Close
              </BarButton>
            }
          >
            <PaneTitle>{file.name}</PaneTitle>
          </PaneBar>
          <iframe title={file.name} src={url} className="min-h-[70vh] w-full flex-1 bg-surface lg:min-h-0" />
        </div>
      ) : (
        <div className="flex flex-1 items-center justify-center p-4 sm:p-8">
          <Dropzone className="w-full max-w-2xl" title="Drop a PDF to read" accept=".pdf,application/pdf" onFiles={(f) => void open(f[0])} onReject={setError}>
            {error ? <Notice tone="error">{error}</Notice> : null}
            <p className="text-[12px] text-ink-3">Uses your browser’s built-in PDF reader: zoom, search (Ctrl/⌘+F) and print.</p>
          </Dropzone>
        </div>
      )}
    </ToolFrame>
  );
}
