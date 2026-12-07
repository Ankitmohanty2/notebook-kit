"use client";

import { Search } from "lucide-react";
import { Dialog } from "radix-ui";
import { lazy, Suspense, useEffect, useState } from "react";
import { Kbd, Spinner } from "@/components/ui/primitives";
import { useUiStore } from "@/lib/storage/prefs-store";

const PaletteBody = lazy(() => import("./palette-body"));

function isEditable(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName);
}

export function CommandPalette() {
  const open = useUiStore((s) => s.searchOpen);
  const setOpen = useUiStore((s) => s.setSearchOpen);
  const [seed, setSeed] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSeed("");
        setOpen(!useUiStore.getState().searchOpen);
        return;
      }
      if (useUiStore.getState().searchOpen || isEditable(e.target)) return;
      if (e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey) {
        e.preventDefault();
        setSeed("");
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setOpen]);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[rgb(var(--ink-rgb)/0.25)]" />
        <Dialog.Content
          aria-describedby={undefined}
          className="anim-pop fixed top-[8dvh] left-1/2 z-50 flex max-h-[80dvh] w-[calc(100vw-24px)] max-w-[640px] -translate-x-1/2 flex-col overflow-hidden rounded-[10px] border-2 border-ink bg-surface shadow-hard-lg"
        >
          <Dialog.Title className="sr-only">Search tools</Dialog.Title>
          {open ? (
            <Suspense fallback={<PaletteFallback />}>
              <PaletteBody initialQuery={seed} onClose={() => setOpen(false)} />
            </Suspense>
          ) : null}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function PaletteFallback() {
  return (
    <div className="flex h-14 items-center gap-3 border-b-2 border-ink px-4">
      <Search className="size-4 text-ink-3" aria-hidden="true" />
      <span className="flex-1 text-[15px] text-ink-3">Loading search…</span>
      <Spinner />
      <Kbd>Esc</Kbd>
    </div>
  );
}
