"use client";

import { Plus, Upload } from "lucide-react";
import { useCallback, useEffect, useId, useRef, useState, type DragEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Kbd } from "@/components/ui/primitives";
import { useModKey } from "@/components/layout/use-mod-key";
import { SITE } from "@/config/site";
import { cn, formatBytes } from "@/lib/utils";

export interface DropzoneProps {
  title: ReactNode;
  subtitle?: ReactNode;
  /** `accept` attribute for the file picker, e.g. "image/*,.pdf". */
  accept?: string;
  multiple?: boolean;
  maxBytes?: number;
  /** Listen for Ctrl/⌘+V anywhere on the page while mounted. */
  pasteAnywhere?: boolean;
  onFiles: (files: File[]) => void;
  onText?: (text: string) => void;
  onReject?: (message: string) => void;
  icon?: ReactNode;
  children?: ReactNode;
  className?: string;
  compact?: boolean;
}

export function validateFiles(files: File[], maxBytes: number): { ok: File[]; rejected: string[] } {
  const ok: File[] = [];
  const rejected: string[] = [];
  for (const f of files) {
    if (f.size === 0) rejected.push(`${f.name} is empty.`);
    else if (f.size > maxBytes) rejected.push(`${f.name} is ${formatBytes(f.size)}; the limit is ${formatBytes(maxBytes)}.`);
    else ok.push(f);
  }
  return { ok, rejected };
}

export function Dropzone({
  title,
  subtitle,
  accept,
  multiple = false,
  maxBytes = SITE.maxFileBytes,
  pasteAnywhere = true,
  onFiles,
  onText,
  onReject,
  icon,
  children,
  className,
  compact = false,
}: DropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const depth = useRef(0);
  const inputId = useId();
  const mod = useModKey();

  const accept_ = useCallback(
    (list: FileList | File[] | null) => {
      if (!list || list.length === 0) return;
      const all = Array.from(list);
      const files = multiple ? all : all.slice(0, 1);
      const { ok, rejected } = validateFiles(files, maxBytes);
      if (rejected.length) onReject?.(rejected.join(" "));
      if (ok.length) onFiles(ok);
    },
    [multiple, maxBytes, onFiles, onReject],
  );

  useEffect(() => {
    if (!pasteAnywhere) return;
    const onPaste = (e: ClipboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName))) return;
      const files = Array.from(e.clipboardData?.files ?? []);
      if (files.length) {
        e.preventDefault();
        accept_(files);
        return;
      }
      const text = e.clipboardData?.getData("text/plain");
      if (text && onText) {
        e.preventDefault();
        onText(text);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [pasteAnywhere, accept_, onText]);

  const onDragEnter = (e: DragEvent) => {
    e.preventDefault();
    depth.current += 1;
    setDragging(true);
  };
  const onDragLeave = (e: DragEvent) => {
    e.preventDefault();
    depth.current = Math.max(0, depth.current - 1);
    if (depth.current === 0) setDragging(false);
  };
  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    depth.current = 0;
    setDragging(false);
    accept_(e.dataTransfer.files);
  };

  const pasteFromClipboard = async () => {
    try {
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const type = item.types.find((t) => !t.startsWith("text/"));
        if (type) {
          const blob = await item.getType(type);
          files.push(new File([blob], `pasted.${type.split("/")[1] ?? "bin"}`, { type }));
        }
      }
      if (files.length) return accept_(files);
      const text = await navigator.clipboard.readText();
      if (text && onText) onText(text);
      else onReject?.("The clipboard has nothing this tool can open.");
    } catch {
      onReject?.(`Clipboard access was blocked. Press ${mod}+V instead.`);
    }
  };

  return (
    <div
      data-dragging={dragging}
      onDragEnter={onDragEnter}
      onDragOver={(e) => e.preventDefault()}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={cn("dropzone gap-3", compact ? "p-5" : "p-8", className)}
    >
      <span className="dropzone-icon">{icon ?? <Upload aria-hidden="true" />}</span>
      <p className={cn("headline mt-2", compact ? "text-[20px]" : "text-[26px]")}>{title}</p>
      {subtitle ? <p className="max-w-md text-[13px] text-ink-2">{subtitle}</p> : null}
      {children}
      <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
        <input
          ref={inputRef}
          id={inputId}
          type="file"
          className="sr-only"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            accept_(e.target.files);
            e.target.value = "";
          }}
          aria-label="Choose file"
          tabIndex={-1}
        />
        <Button variant="primary" size="lg" onClick={() => inputRef.current?.click()}>
          <Plus className="size-4" aria-hidden="true" />
          Choose {multiple ? "files" : "file"}
        </Button>
        <button
          type="button"
          onClick={() => void pasteFromClipboard()}
          className="flex items-center gap-1.5 text-[12.5px] font-semibold text-ink-2 hover:text-ink"
        >
          or paste <Kbd>{mod}</Kbd>
          <Kbd>V</Kbd>
        </button>
      </div>
      <p className="local-note mt-1 text-[10px]">Your files stay on this device</p>
    </div>
  );
}
