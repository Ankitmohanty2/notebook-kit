"use client";

import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export type StatusTone = "idle" | "busy" | "ok" | "error" | "warning";

const TONE_DOT: Record<StatusTone, string> = {
  idle: "bg-ink-4",
  busy: "bg-warning animate-pulse",
  ok: "bg-success",
  error: "bg-danger",
  warning: "bg-warning",
};

interface ToolFrameProps {
  children: ReactNode;
  rail?: ReactNode;
  status: ReactNode;
  tone?: StatusTone;
  /** Right side of the status bar; defaults to the privacy note. */
  statusEnd?: ReactNode;
  className?: string;
}

/**
 * Full-height tool workspace: main area, optional 300px settings rail,
 * and a 28px status bar. On small screens the rail stacks under the main area.
 */
export function ToolFrame({ children, rail, status, tone = "idle", statusEnd, className }: ToolFrameProps) {
  return (
    <div className={cn("flex flex-col border-b-2 border-ink lg:h-[calc(100dvh-var(--header-height))]", className)}>
      <div className="flex min-h-0 flex-1 flex-col lg:flex-row">
        <div className="flex min-h-[420px] min-w-0 flex-1 flex-col lg:min-h-0">{children}</div>
        {rail ? (
          <aside
            aria-label="Settings"
            className="scrollbar-thin border-t-2 border-ink bg-paper lg:w-[300px] lg:shrink-0 lg:overflow-y-auto lg:border-t-0 lg:border-s-2"
          >
            {rail}
          </aside>
        ) : null}
      </div>
      <div className="flex h-7 shrink-0 items-center gap-3 border-t-2 border-ink bg-paper px-3 font-mono text-[10.5px] font-semibold">
        <span className={cn("size-2 shrink-0 rounded-full", TONE_DOT[tone])} aria-hidden="true" />
        <span role="status" aria-live="polite" className={cn("min-w-0 flex-1 truncate", tone === "error" && "text-danger")}>
          {status}
        </span>
        <span className="hidden shrink-0 text-ink-3 sm:inline">{statusEnd ?? "Runs in this browser · nothing uploaded"}</span>
      </div>
    </div>
  );
}

/** Strip above a pane: tabs or a title on the left, actions on the right. */
export function PaneBar({ children, actions, className }: { children?: ReactNode; actions?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex h-10 shrink-0 items-center gap-2 border-b-2 border-ink bg-paper px-2.5", className)}>
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">{children}</div>
      {actions ? <div className="flex shrink-0 items-center gap-1">{actions}</div> : null}
    </div>
  );
}

export function PaneTitle({ children }: { children: ReactNode }) {
  return <span className="label px-1 text-[10px]">{children}</span>;
}

/** Small icon+text button for pane bars. */
export function BarButton({ className, children, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "flex h-7 items-center gap-1.5 rounded-[5px] px-2 text-[12px] font-bold whitespace-nowrap text-ink-2 hover:bg-hover hover:text-ink disabled:pointer-events-none disabled:opacity-40 [&_svg]:size-3.5",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/** Tab buttons for switching views inside a pane. */
export function PaneTabs<T extends string>({
  tabs,
  value,
  onChange,
  label,
}: {
  tabs: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="flex items-center gap-0.5">
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          role="tab"
          aria-selected={value === t.value}
          onClick={() => onChange(t.value)}
          className={cn(
            "h-10 border-b-2 px-2 text-[12.5px] font-bold",
            value === t.value ? "-mb-0.5 border-ink text-ink" : "border-transparent text-ink-3 hover:text-ink",
          )}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

/** Message box for errors and warnings inside a pane. */
export function Notice({ tone, children, className }: { tone: "error" | "warning" | "info"; children: ReactNode; className?: string }) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={cn(
        "rounded-[6px] border-2 px-3 py-2 text-[12.5px] font-semibold",
        tone === "error" && "border-danger bg-danger-soft text-ink",
        tone === "warning" && "border-warning bg-warning-soft text-ink",
        tone === "info" && "border-line-mid bg-surface-2 text-ink-2",
        className,
      )}
    >
      {children}
    </div>
  );
}
