"use client";

import { ArrowDown, ArrowUp, Download, FileText, FileUp, Play, Plus, Square, Trash2, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import { downloadBlob } from "@/lib/download";
import { detectFile } from "@/lib/files/detect";
import { cn, errorMessage, formatBytes, formatNumber, percentDelta } from "@/lib/utils";
import { BarButton, Notice, PaneBar, PaneTitle, ToolFrame } from "../shared/frame";
import { OptionsPanel, RailSection, useOptions } from "../shared/options";
import { describeError } from "../shared/use-computed";
import { useHandoff } from "../shared/use-tool-input";
import type { OptionSpec, OptionValues, ToolProps } from "../types";
import type { OutputFile, PdfResult, ReportSection } from "./common";
import { describePdfFile, runPdfJob } from "./run";

/** pdf-lib keeps the whole document in memory; beyond this, tabs tend to run out. */
const MAX_PDF_BYTES = 400 * 1024 * 1024;

export interface PdfToolConfig {
  op: string;
  action: string;
  options?: readonly OptionSpec[];
  /** "pdf" (default), "image" for images → PDF, or "text" for a typed/opened text document. */
  input?: "pdf" | "image" | "text";
  multiple?: boolean;
  minFiles?: number;
  maxFiles?: number;
  /** Show move up/down controls; order matters for the operation. */
  orderable?: boolean;
  /** Run automatically whenever files or options change (for inspectors). */
  auto?: boolean;
  /** Run automatically when files are added, but wait for the button after option changes. */
  autoOnFiles?: boolean;
  dropTitle?: string;
  dropSubtitle?: string;
  /** Labels for files by position, e.g. ["Fronts", "Backs"]. */
  slotLabels?: readonly string[];
  note?: ReactNode;
}

interface Item {
  id: number;
  file: File;
  info?: { pages: number; encrypted: boolean } | { error: string };
}

type Job =
  | { state: "idle" }
  | { state: "running"; done: number; total: number; label?: string }
  | { state: "done"; result: PdfResult; inputBytes: number }
  | { state: "error"; message: string };

const ACCEPT = { pdf: ".pdf,application/pdf", image: "image/*", text: ".txt,.md,.log,.csv,text/plain" } as const;

let nextId = 1;

function ReportView({ sections }: { sections: ReportSection[] }) {
  return (
    <div className="flex flex-col gap-4">
      {sections.map((s) => (
        <section key={s.title} className="card overflow-hidden">
          <h3 className="label border-b-2 border-ink bg-paper px-3 py-2 text-[10px]">{s.title}</h3>
          {s.rows ? (
            <dl className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] text-[13px]">
              {s.rows.map(([k, v], i) => (
                <div key={i} className="contents">
                  <dt className="border-b border-line-soft px-3 py-1.5 font-semibold text-ink-2">{k}</dt>
                  <dd className="border-b border-line-soft px-3 py-1.5 font-mono text-[12.5px] break-words">{v}</dd>
                </div>
              ))}
            </dl>
          ) : null}
          {s.table ? (
            s.table.rows.length ? (
              <div className="scrollbar-thin max-h-[420px] overflow-auto">
                <table className="w-full text-[12.5px]">
                  <thead className="sticky top-0 bg-surface-2">
                    <tr>
                      {s.table.columns.map((c) => (
                        <th key={c} scope="col" className="px-3 py-1.5 text-start font-bold whitespace-nowrap">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {s.table.rows.map((r, i) => (
                      <tr key={i} className="border-t border-line-soft">
                        {r.map((c, j) => (
                          <td key={j} className="px-3 py-1.5 font-mono whitespace-nowrap">
                            {c}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="px-3 py-2 text-[13px] text-ink-3">Nothing to list.</p>
            )
          ) : null}
        </section>
      ))}
    </div>
  );
}

function blobOf(f: OutputFile) {
  return new Blob([f.bytes as Uint8Array<ArrayBuffer>], { type: f.mime });
}

function Outputs({ files, inputBytes, slug }: { files: OutputFile[]; inputBytes: number; slug: string }) {
  const urls = useMemo(() => files.map((f) => URL.createObjectURL(blobOf(f))), [files]);
  useEffect(() => () => urls.forEach((u) => URL.revokeObjectURL(u)), [urls]);
  const [zipping, setZipping] = useState(false);

  const zipAll = async () => {
    setZipping(true);
    try {
      const { zip } = await import("fflate");
      const used = new Map<string, number>();
      const entries: Record<string, Uint8Array> = {};
      for (const f of files) {
        const n = used.get(f.name) ?? 0;
        used.set(f.name, n + 1);
        entries[n ? f.name.replace(/(\.[^.]+)?$/, `-${n + 1}$1`) : f.name] = f.bytes;
      }
      const data = await new Promise<Uint8Array>((resolve, reject) =>
        zip(entries, { level: 0 }, (err, out) => (err ? reject(err) : resolve(out))),
      );
      downloadBlob(new Blob([data as Uint8Array<ArrayBuffer>], { type: "application/zip" }), `${slug}.zip`);
    } catch (e) {
      toast.error(`Couldn’t build the ZIP: ${errorMessage(e)}`);
    } finally {
      setZipping(false);
    }
  };

  const total = files.reduce((n, f) => n + f.bytes.length, 0);
  const firstPdf = files.findIndex((f) => f.mime === "application/pdf");
  const images = files.map((f, i) => ({ f, url: urls[i] })).filter(({ f }) => f.mime.startsWith("image/") && f.mime !== "image/jp2");

  return (
    <section aria-label="Results" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="headline text-[18px]">
          {files.length === 1 ? "Ready" : `${formatNumber(files.length)} files ready`}
        </h3>
        <span className="font-mono text-[12px] text-ink-3">
          {formatBytes(total)}
          {files.length === 1 && inputBytes ? ` · ${percentDelta(inputBytes, total) <= 0 ? "" : "+"}${formatNumber(percentDelta(inputBytes, total), 1)}% vs original` : ""}
        </span>
        <span className="flex-1" />
        {files.length > 1 ? (
          <Button size="sm" onClick={() => void zipAll()} loading={zipping}>
            <Download className="size-3.5" aria-hidden="true" /> Download all (.zip)
          </Button>
        ) : null}
        {files.length === 1 ? (
          <Button variant="primary" onClick={() => downloadBlob(blobOf(files[0]), files[0].name)}>
            <Download className="size-4" aria-hidden="true" /> Download {files[0].name.split(".").pop()?.toUpperCase()}
          </Button>
        ) : null}
      </div>
      {files.length > 1 ? (
        <ul className="card scrollbar-thin max-h-[320px] overflow-y-auto">
          {files.map((f, i) => (
            <li key={i} className="flex items-center gap-3 border-b-2 border-line-soft px-3 py-2 last:border-b-0">
              <FileText className="size-4 shrink-0 text-ink-3" aria-hidden="true" />
              <span className="min-w-0 flex-1 truncate text-[13px] font-semibold">{f.name}</span>
              <span className="shrink-0 font-mono text-[11.5px] text-ink-3">
                {f.pages ? `${f.pages} p · ` : ""}
                {formatBytes(f.bytes.length)}
              </span>
              <BarButton onClick={() => downloadBlob(blobOf(f), f.name)} aria-label={`Download ${f.name}`}>
                <Download aria-hidden="true" /> Save
              </BarButton>
            </li>
          ))}
        </ul>
      ) : null}
      {firstPdf >= 0 ? (
        <iframe
          title={`Preview of ${files[firstPdf].name}`}
          src={urls[firstPdf]}
          className="h-[560px] w-full rounded-[8px] border-2 border-ink bg-surface"
        />
      ) : images.length ? (
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(140px,1fr))] gap-2">
          {images.slice(0, 48).map(({ f, url }) => (
            <li key={url} className="card overflow-hidden">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={url} alt={f.name} className="aspect-square w-full bg-surface-2 object-contain" />
              <p className="truncate px-2 py-1 font-mono text-[10.5px]">{f.name}</p>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function pdfTool(config: PdfToolConfig) {
  const specs = config.options ?? [];
  const input = config.input ?? "pdf";
  const minFiles = config.minFiles ?? 1;

  function PdfTool({ slug }: ToolProps) {
    const { values, set } = useOptions<OptionValues>(specs);
    const [items, setItems] = useState<Item[]>([]);
    const [text, setText] = useState("");
    const [job, setJob] = useState<Job>({ state: "idle" });
    const [rejected, setRejected] = useState<string | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const textFileRef = useRef<HTMLInputElement>(null);

    useEffect(() => () => abortRef.current?.abort(), []);

    const addFiles = useCallback(async (files: File[]) => {
      const problems: string[] = [];
      const accepted: Item[] = [];
      for (const file of files) {
        if (input === "pdf" && file.size > MAX_PDF_BYTES) {
          problems.push(`${file.name} is ${formatBytes(file.size)}; PDFs up to ${formatBytes(MAX_PDF_BYTES)} can be handled in a browser tab.`);
          continue;
        }
        const d = await detectFile(file);
        const ok = input === "pdf" ? d.kind === "pdf" : input === "image" ? d.kind === "image" : d.kind !== "unknown" && d.kind !== "pdf" && d.kind !== "image";
        if (!ok) problems.push(`${file.name} is ${d.kind === "unknown" ? "an unrecognised file type" : `detected as ${d.label}`}, not ${input === "pdf" ? "a PDF" : input === "image" ? "an image" : "text"}.`);
        else accepted.push({ id: nextId++, file });
      }
      setRejected(problems.length ? problems.join(" ") : null);
      if (!accepted.length) return;
      setJob({ state: "idle" });
      setItems((prev) => {
        const merged = config.multiple ? [...prev, ...accepted] : accepted.slice(0, 1);
        return config.maxFiles ? merged.slice(0, config.maxFiles) : merged;
      });
      if (input === "text") {
        setText(await accepted[0].file.text());
        return;
      }
      if (input !== "pdf") return;
      for (const item of accepted) {
        describePdfFile(item.file)
          .then((info) => setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, info } : p))))
          .catch(() => setItems((prev) => prev.map((p) => (p.id === item.id ? { ...p, info: { error: "Couldn’t read" } } : p))));
      }
    }, []);

    useHandoff(slug, ({ files, text: t }) => {
      if (files.length) void addFiles(files);
      else if (t && input === "text") setText(t);
    });

    const ready = input === "text" ? text.trim().length > 0 : items.length >= minFiles;
    const running = job.state === "running";

    const run = useCallback(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setJob({ state: "running", done: 0, total: 1 });
      try {
        const opts = input === "text" ? { ...values, text } : values;
        const files = input === "text" ? [] : items.map((i) => i.file);
        const result = await runPdfJob(config.op, files, opts, {
          signal: controller.signal,
          onProgress: (done, total, label) => !controller.signal.aborted && setJob({ state: "running", done, total, label }),
        });
        if (controller.signal.aborted) return;
        const inputBytes = files.reduce((n, f) => n + f.size, 0);
        setJob({ state: "done", result, inputBytes });
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") {
          setJob({ state: "idle" });
          return;
        }
        setJob({ state: "error", message: describeError(e) });
      }
    }, [items, values, text]);

    // Inspectors re-run whenever their inputs change.
    const autoKey =
      (config.auto || config.autoOnFiles) && ready ? `${items.map((i) => i.id).join(",")}|${config.auto ? JSON.stringify(values) : ""}` : null;
    const lastAuto = useRef<string | null>(null);
    useEffect(() => {
      if (!autoKey || autoKey === lastAuto.current) return;
      lastAuto.current = autoKey;
      void run();
    }, [autoKey, run]);

    const move = (index: number, by: number) =>
      setItems((prev) => {
        const next = [...prev];
        const [it] = next.splice(index, 1);
        next.splice(index + by, 0, it);
        return next;
      });
    const remove = (id: number) => {
      setItems((prev) => prev.filter((p) => p.id !== id));
      setJob({ state: "idle" });
    };
    const clear = () => {
      abortRef.current?.abort();
      setItems([]);
      setText("");
      setJob({ state: "idle" });
      setRejected(null);
    };

    const setOption = (key: string, v: string | number | boolean) => {
      set(key, v);
      if (!config.auto && job.state === "done") setJob({ state: "idle" });
    };

    const totalPages = items.reduce((n, i) => n + (i.info && "pages" in i.info ? i.info.pages : 0), 0);
    const status =
      job.state === "running"
        ? `${job.label ?? "Working"}… ${job.total > 1 ? `${Math.round((job.done / job.total) * 100)}%` : ""}`
        : job.state === "error"
          ? job.message
          : job.state === "done"
            ? job.result.files.length
              ? `Done · ${job.result.files.length} file${job.result.files.length === 1 ? "" : "s"} ready to download`
              : "Done"
            : items.length
              ? `${items.length} file${items.length === 1 ? "" : "s"}${totalPages ? ` · ${formatNumber(totalPages)} page${totalPages === 1 ? "" : "s"}` : ""}`
              : input === "text"
                ? text
                  ? `${formatNumber(text.length)} characters`
                  : "Type or open a text file"
                : `Add ${config.multiple ? "files" : "a file"} to start`;
    const tone = job.state === "running" ? "busy" : job.state === "error" ? "error" : job.state === "done" ? "ok" : "idle";

    const needMore = input !== "text" && items.length > 0 && items.length < minFiles ? `Add ${minFiles - items.length} more file${minFiles - items.length === 1 ? "" : "s"}.` : null;
    const hasEncrypted = items.some((i) => i.info && "encrypted" in i.info && i.info.encrypted);

    const rail = (
      <>
        {specs.length ? <OptionsPanel specs={specs} values={values} onChange={setOption} /> : null}
        {!config.auto ? (
          <RailSection title="Run">
            {running ? (
              <>
                <div
                  role="progressbar"
                  aria-label="Progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round((job.done / Math.max(1, job.total)) * 100)}
                  className="h-2.5 overflow-hidden rounded-full border-2 border-ink bg-surface-2"
                >
                  <div className="h-full bg-cat transition-[width]" style={{ width: `${(job.done / Math.max(1, job.total)) * 100}%` }} />
                </div>
                <Button variant="danger" onClick={() => abortRef.current?.abort()}>
                  <Square className="size-3.5" aria-hidden="true" /> Cancel
                </Button>
              </>
            ) : (
              <Button variant="primary" size="lg" disabled={!ready} onClick={() => void run()}>
                <Play className="size-4" aria-hidden="true" /> {config.action}
              </Button>
            )}
            {needMore ? <p className="text-[12px] text-ink-3">{needMore}</p> : null}
          </RailSection>
        ) : null}
        {config.note ? (
          <RailSection title="About">
            <div className="text-[12px] text-ink-2">{config.note}</div>
          </RailSection>
        ) : null}
      </>
    );

    const hasInput = input === "text" ? true : items.length > 0;

    return (
      <ToolFrame rail={rail} status={status} tone={tone} statusEnd="Runs in this browser · nothing uploaded">
        <div className="scrollbar-thin flex min-h-0 flex-1 flex-col overflow-y-auto">
          {!hasInput ? (
            <div className="flex flex-1 items-center justify-center p-4 sm:p-8">
              <Dropzone
                className="w-full max-w-2xl"
                title={config.dropTitle ?? (config.multiple ? "Drop PDFs here" : "Drop a PDF here")}
                subtitle={config.dropSubtitle}
                accept={ACCEPT[input]}
                multiple={!!config.multiple}
                onFiles={(f) => void addFiles(f)}
                onReject={setRejected}
              >
                {rejected ? <Notice tone="error">{rejected}</Notice> : null}
              </Dropzone>
            </div>
          ) : (
            <>
              <PaneBar
                actions={
                  <>
                    {input === "text" ? (
                      <>
                        <input
                          ref={textFileRef}
                          type="file"
                          hidden
                          accept={ACCEPT.text}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) void addFiles([f]);
                            e.target.value = "";
                          }}
                        />
                        <BarButton onClick={() => textFileRef.current?.click()}>
                          <FileUp aria-hidden="true" /> Open
                        </BarButton>
                      </>
                    ) : config.multiple ? (
                      <AddMore accept={ACCEPT[input]} onFiles={(f) => void addFiles(f)} />
                    ) : null}
                    <BarButton onClick={clear}>
                      <X aria-hidden="true" /> {input === "text" ? "Clear" : "Start over"}
                    </BarButton>
                  </>
                }
              >
                <PaneTitle>{input === "text" ? "Text" : config.multiple ? "Files" : "File"}</PaneTitle>
              </PaneBar>
              <div className="flex flex-col gap-4 p-4">
                {input === "text" ? (
                  <textarea
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      if (job.state === "done") setJob({ state: "idle" });
                    }}
                    aria-label="Text"
                    placeholder="Type or paste text, or open a .txt file"
                    className="scrollbar-thin min-h-[260px] w-full resize-y rounded-[8px] border-2 border-ink bg-field p-3 font-mono text-[13px] outline-none focus-visible:bg-surface"
                  />
                ) : (
                  <ol className="card">
                    {items.map((item, i) => (
                      <li key={item.id} className="flex items-center gap-3 border-b-2 border-line-soft px-3 py-2.5 last:border-b-0">
                        <span className="w-5 shrink-0 text-end font-mono text-[11px] text-ink-4">{i + 1}</span>
                        <FileText className="size-4 shrink-0 text-ink-3" aria-hidden="true" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold">
                            {config.slotLabels?.[i] ? <span className="label me-1.5 text-[9.5px]">{config.slotLabels[i]}</span> : null}
                            {item.file.name}
                          </span>
                          <span className={cn("font-mono text-[11px]", item.info && "error" in item.info ? "text-danger" : "text-ink-3")}>
                            {formatBytes(item.file.size)}
                            {input === "pdf"
                              ? item.info
                                ? "error" in item.info
                                  ? ` · ${item.info.error}`
                                  : ` · ${item.info.pages} page${item.info.pages === 1 ? "" : "s"}${item.info.encrypted ? " · protected" : ""}`
                                : " · reading…"
                              : ""}
                          </span>
                        </span>
                        {config.orderable && items.length > 1 ? (
                          <>
                            <BarButton onClick={() => move(i, -1)} disabled={i === 0 || running} aria-label={`Move ${item.file.name} up`}>
                              <ArrowUp aria-hidden="true" />
                            </BarButton>
                            <BarButton onClick={() => move(i, 1)} disabled={i === items.length - 1 || running} aria-label={`Move ${item.file.name} down`}>
                              <ArrowDown aria-hidden="true" />
                            </BarButton>
                          </>
                        ) : null}
                        <BarButton onClick={() => remove(item.id)} disabled={running} aria-label={`Remove ${item.file.name}`}>
                          <Trash2 aria-hidden="true" />
                        </BarButton>
                      </li>
                    ))}
                  </ol>
                )}
                {rejected ? <Notice tone="error">{rejected}</Notice> : null}
                {hasEncrypted ? (
                  <Notice tone="warning">A protected PDF can be inspected, but it has to be unlocked before its pages can be changed.</Notice>
                ) : null}
                {needMore && config.multiple ? (
                  <Notice tone="info">
                    {needMore} {config.slotLabels ? `Expected: ${config.slotLabels.join(", then ")}.` : ""}
                  </Notice>
                ) : null}
                {job.state === "running" && config.auto ? <p className="text-[13px] text-ink-3">Reading…</p> : null}
                {job.state === "error" ? <Notice tone="error">{job.message}</Notice> : null}
                {job.state === "done" ? (
                  <>
                    {job.result.notice ? <Notice tone="info">{job.result.notice}</Notice> : null}
                    {job.result.report ? <ReportView sections={job.result.report} /> : null}
                    {job.result.files.length ? <Outputs files={job.result.files} inputBytes={job.inputBytes} slug={slug} /> : null}
                  </>
                ) : null}
              </div>
            </>
          )}
        </div>
      </ToolFrame>
    );
  }
  return PdfTool;
}

function AddMore({ accept, onFiles }: { accept: string; onFiles: (files: File[]) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  return (
    <>
      <input
        ref={ref}
        type="file"
        hidden
        multiple
        accept={accept}
        onChange={(e) => {
          if (e.target.files?.length) onFiles(Array.from(e.target.files));
          e.target.value = "";
        }}
      />
      <BarButton onClick={() => ref.current?.click()}>
        <Plus aria-hidden="true" /> Add files
      </BarButton>
    </>
  );
}
