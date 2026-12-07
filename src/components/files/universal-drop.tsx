"use client";

import { AlertTriangle, ArrowRight, Plus, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Dropzone } from "@/components/files/dropzone";
import { toast } from "@/components/ui/toast";
import { detectFile, type Detection } from "@/lib/files/detect";
import { useHandoffStore } from "@/lib/files/handoff";
import type { SearchableTool } from "@/lib/search/search";
import { useUserStore } from "@/lib/storage/user-store";
import { formatBytes } from "@/lib/utils";

const FORMATS = ["Image", "PDF", "CSV", "JSON", "ZIP", "Text", "Audio", "Video", "SVG", "Font"];

interface Detected {
  file: File;
  detection: Detection;
  suggestions: SearchableTool[];
}

/** Picks the tools that accept a detected kind, implemented ones first. */
export function suggestTools(index: readonly SearchableTool[], kind: Detection["kind"], limit = 6): SearchableTool[] {
  if (kind === "unknown") return index.filter((t) => t.accepts.includes("any") && t.implemented).slice(0, limit);
  const kinds = kind === "svg" ? ["svg", "image"] : [kind];
  const matches = index.filter((t) => t.accepts.some((a) => kinds.includes(a)));
  return [...matches.filter((t) => t.implemented), ...matches.filter((t) => !t.implemented)].slice(0, limit);
}

export function UniversalDrop() {
  const router = useRouter();
  const [items, setItems] = useState<Detected[]>([]);
  const [busy, setBusy] = useState(false);
  const recordFile = useUserStore((s) => s.recordFile);
  const give = useHandoffStore((s) => s.give);

  const onFiles = async (files: File[]) => {
    setBusy(true);
    try {
      const { SEARCH_INDEX } = await import("@/lib/search/index-data");
      const detected = await Promise.all(
        files.map(async (file) => {
          const detection = await detectFile(file);
          return { file, detection, suggestions: suggestTools(SEARCH_INDEX, detection.kind) };
        }),
      );
      setItems(detected);
      for (const d of detected) {
        void recordFile({ name: d.file.name, size: d.file.size, kind: d.detection.kind, mime: d.detection.mime, toolSlug: null });
      }
    } catch {
      toast.error("Could not read that file.");
    } finally {
      setBusy(false);
    }
  };

  const onText = (text: string) => {
    const file = new File([text], text.trimStart().startsWith("{") || text.trimStart().startsWith("[") ? "pasted.json" : "pasted.txt", {
      type: "text/plain",
    });
    void onFiles([file]);
  };

  const open = (tool: SearchableTool, file: File) => {
    give(tool.slug, [file]);
    router.push(`/tools/${tool.slug}/`);
  };

  return (
    <div data-cat="text" className="flex flex-col gap-4">
      <Dropzone
        title="Drop anything"
        subtitle={<span className="text-[15px] font-bold text-[#111]">We’ll figure out what it is.</span>}
        multiple
        onFiles={(f) => void onFiles(f)}
        onText={onText}
        onReject={(m) => toast.error(m)}
        icon={<Plus strokeWidth={2.5} aria-hidden="true" />}
        className="items-start bg-cat text-left text-[#111] [--ink-2:#26241f] [&_.headline]:text-[34px]"
      >
        <span className="absolute top-3 right-3 rounded-[4px] border-2 border-[#111] bg-surface px-1.5 py-0.5 font-mono text-[9.5px] font-black tracking-[0.08em] text-ink uppercase">
          Universal drop
        </span>
        <ul className="flex flex-wrap gap-1.5" aria-label="Supported formats">
          {FORMATS.map((f) => (
            <li
              key={f}
              className="rounded-[3px] border-[1.5px] border-[#111] bg-[#fffdf8] px-1.5 font-mono text-[10px] leading-5 font-bold text-[#111] uppercase"
            >
              {f}
            </li>
          ))}
        </ul>
      </Dropzone>

      {busy ? <p className="label" role="status">Reading file…</p> : null}

      {items.length ? (
        <section aria-label="Detected files" className="card anim-rise p-4">
          <div className="mb-3 flex items-center justify-between">
            <p className="label">Detected {items.length === 1 ? "file" : `${items.length} files`}</p>
            <button
              type="button"
              onClick={() => setItems([])}
              aria-label="Clear detected files"
              className="text-ink-3 hover:text-ink"
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </div>
          <ul className="flex flex-col gap-4">
            {items.map(({ file, detection, suggestions }) => (
              <li key={`${file.name}-${file.size}`} className="flex flex-col gap-2">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="min-w-0 truncate text-[14px] font-extrabold">{file.name}</span>
                  <span className="font-mono text-[11.5px] text-ink-2">
                    {detection.label} · {formatBytes(file.size)} · {detection.mime}
                  </span>
                </div>
                {detection.extensionMismatch ? (
                  <p className="flex items-center gap-1.5 text-[12px] font-semibold text-warning">
                    <AlertTriangle className="size-3.5" aria-hidden="true" />
                    The file name says one format but the contents look like {detection.label}.
                  </p>
                ) : null}
                {suggestions.length ? (
                  <ul className="flex flex-wrap gap-2" aria-label={`Tools for ${file.name}`}>
                    {suggestions.map((t) => (
                      <li key={t.slug} data-cat={t.category}>
                        <button
                          type="button"
                          onClick={() => open(t, file)}
                          className="chip"
                          disabled={!t.implemented}
                          title={t.implemented ? t.description : "Planned. Not available yet."}
                        >
                          <span className="size-2.5 rounded-[2px] border-[1.5px] border-ink bg-cat" aria-hidden="true" />
                          {t.name}
                          {t.implemented ? <ArrowRight className="size-3" aria-hidden="true" /> : <span className="text-ink-3">· planned</span>}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[12.5px] text-ink-2">No tool opens this kind of file yet.</p>
                )}
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}
