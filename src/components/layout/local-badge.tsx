"use client";

import { Popover } from "radix-ui";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LocalBadgeProps {
  /** Set to "network" for tools that contact a remote server. */
  mode?: "local" | "network";
  className?: string;
}

export function LocalBadge({ mode = "local", className }: LocalBadgeProps) {
  const local = mode === "local";
  return (
    <Popover.Root>
      <Popover.Trigger
        className={cn(
          "inline-flex h-8 items-center gap-1.5 rounded-[6px] border-2 border-ink px-2 font-mono text-[10.5px] font-bold tracking-[0.08em] text-[#111] uppercase shadow-hard-sm transition-transform hover:-translate-x-px hover:-translate-y-px",
          local ? "bg-mint" : "bg-yellow",
          className,
        )}
      >
        <span className="size-2 rounded-full border-2 border-[#111] bg-white" aria-hidden="true" />
        {local ? "Local" : "Network"}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          className="anim-pop z-50 w-72 rounded-[10px] border-2 border-ink bg-surface p-4 text-[13px] shadow-hard"
        >
          <p className="label mb-2">{local ? "Runs on this device" : "Uses the network"}</p>
          <p className="text-ink-2">
            {local
              ? "Files and text are processed by this browser tab. Nothing is uploaded, and no account is needed."
              : "This tool sends requests from your browser to the address you enter. Nothing is routed through Notebook Kit servers."}
          </p>
          <Link href="/privacy/" className="mt-3 inline-block font-bold underline underline-offset-2">
            How privacy works
          </Link>
          <Popover.Arrow className="fill-ink" />
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}
