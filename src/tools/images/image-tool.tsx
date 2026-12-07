"use client";

import { Download, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { Button } from "@/components/ui/button";
import { downloadBlob } from "@/lib/download";
import { detectFile } from "@/lib/files/detect";
import { formatBytes } from "@/lib/utils";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { OptionsPanel, RailSection, useOptions } from "../shared/options";
import { useHandoff } from "../shared/use-tool-input";
import type { ImageToolConfig } from "./configs";
import { runImage } from "./run";

export function imageTool(config: ImageToolConfig) {
  const specs = config.options ?? [];
  return function ImageTool({ slug }: { slug: string }) {
    const { values, set } = useOptions(specs);
    const [file, setFile] = useState<File | null>(null);
    const [sourceUrl, setSourceUrl] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);
    const [out, setOut] = useState<Awaited<ReturnType<typeof runImage>> | null>(null);
    const url = useMemo(() => (out && out.mime.startsWith("image/") ? URL.createObjectURL(new Blob([out.bytes as Uint8Array<ArrayBuffer>], { type: out.mime })) : null), [out]);
    useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);
    useEffect(() => () => void (sourceUrl && URL.revokeObjectURL(sourceUrl)), [sourceUrl]);

    useHandoff(slug, ({ files }) => files[0] && void pick(files[0]));

    const pick = async (f: File) => {
      const d = await detectFile(f);
      if (d.kind !== "image") {
        setError(`${f.name} is not an image.`);
        return;
      }
      setError(null);
      setFile(f);
      setOut(null);
      setSourceUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return URL.createObjectURL(f);
      });
      if (config.auto) void run(f);
    };

    const run = useCallback(
      async (f: File = file!) => {
        if (!f) return;
        setBusy(true);
        setError(null);
        try {
          const bytes = new Uint8Array(await f.arrayBuffer());
          const result = await runImage(bytes, f.name, config.op, { ...values, ...config.fixed });
          setOut(result);
        } catch (e) {
          setError(e instanceof Error ? e.message : "Failed.");
        } finally {
          setBusy(false);
        }
      },
      [file, values, config],
    );

    const rail = (
      <>
        {specs.length ? <OptionsPanel specs={specs} values={values} onChange={set} /> : null}
        <RailSection title="Run">
          <Button variant="primary" disabled={!file || busy} onClick={() => void run()}>
            {config.action}
          </Button>
        </RailSection>
      </>
    );

    return (
      <ToolFrame rail={rail} status={busy ? "Working…" : out ? "Done" : file ? file.name : "Add an image"} tone={busy ? "busy" : out ? "ok" : "idle"}>
        {!file ? (
          <div className="flex flex-1 items-center justify-center p-8">
            <Dropzone title="Drop an image" accept="image/*" onFiles={(fs) => void pick(fs[0])} onReject={setError}>
              {error ? <Notice tone="error">{error}</Notice> : null}
            </Dropzone>
          </div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col">
            <PaneBar actions={<BarButton onClick={() => { if (sourceUrl) URL.revokeObjectURL(sourceUrl); setSourceUrl(null); setFile(null); setOut(null); }}><X aria-hidden="true" /> Start over</BarButton>}>
              <PaneTitle>{file.name}</PaneTitle>
            </PaneBar>
            <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4">
              <p className="text-[13px] text-ink-2">{formatBytes(file.size)}</p>
              {error ? <Notice tone="error">{error}</Notice> : null}
              {sourceUrl && !out ? (
                <>
                  <p className="label text-[10px]">Source</p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={sourceUrl} alt="Source" className="max-h-[min(50vh,480px)] w-full object-contain" />
                </>
              ) : null}
              {out ? (
                <>
                  {out.mime.startsWith("image/") ? (
                    <p className="font-mono text-[12px]">
                      {out.width} × {out.height} px · {formatBytes(out.bytes.length)}
                    </p>
                  ) : (
                    <p className="font-mono text-[12px]">{out.mime} · {formatBytes(out.bytes.length)}</p>
                  )}
                  {url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img src={url} alt="Result" className="max-h-[min(480px,50vh)] w-full object-contain" />
                  ) : out.mime === "application/zip" ? (
                    <Notice tone="info">Your file is a ZIP archive. Use Download to save it — open a dedicated pack tool for previews.</Notice>
                  ) : (
                    <textarea readOnly className="min-h-[120px] w-full font-mono text-[12px]" value={new TextDecoder().decode(out.bytes)} />
                  )}
                  <Button onClick={() => downloadBlob(new Blob([out.bytes as Uint8Array<ArrayBuffer>], { type: out.mime }), out.name)}>
                    <Download aria-hidden="true" /> Download
                  </Button>
                </>
              ) : null}
            </div>
          </div>
        )}
      </ToolFrame>
    );
  };
}