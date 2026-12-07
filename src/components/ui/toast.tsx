"use client";

import { CircleAlert, CircleCheck, Info, X } from "lucide-react";
import { create } from "zustand";
import { cn } from "@/lib/utils";

type ToastTone = "info" | "success" | "error";

interface ToastItem {
  id: number;
  tone: ToastTone;
  message: string;
}

interface ToastState {
  items: ToastItem[];
  push: (tone: ToastTone, message: string) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

const useToastStore = create<ToastState>((set, get) => ({
  items: [],
  push(tone, message) {
    const id = nextId++;
    set({ items: [...get().items.slice(-3), { id, tone, message }] });
    window.setTimeout(() => get().dismiss(id), tone === "error" ? 6000 : 3200);
  },
  dismiss(id) {
    set({ items: get().items.filter((t) => t.id !== id) });
  },
}));

export const toast = {
  info: (m: string) => useToastStore.getState().push("info", m),
  success: (m: string) => useToastStore.getState().push("success", m),
  error: (m: string) => useToastStore.getState().push("error", m),
};

const ICON = { info: Info, success: CircleCheck, error: CircleAlert } as const;

export function Toaster() {
  const items = useToastStore((s) => s.items);
  const dismiss = useToastStore((s) => s.dismiss);
  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-20 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-10"
    >
      {items.map((t) => {
        const Icon = ICON[t.tone];
        return (
          <div
            key={t.id}
            role={t.tone === "error" ? "alert" : "status"}
            className={cn(
              "anim-pop pointer-events-auto flex max-w-md items-center gap-2.5 rounded-[6px] border-2 border-ink bg-surface px-3 py-2 text-[13px] font-semibold shadow-hard",
              t.tone === "error" && "border-danger",
            )}
          >
            <Icon
              className={cn("size-4 shrink-0", t.tone === "success" && "text-success", t.tone === "error" && "text-danger")}
              aria-hidden="true"
            />
            <span>{t.message}</span>
            <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="ms-1 text-ink-3 hover:text-ink">
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
