"use client";

import { Kbd } from "@/components/ui/primitives";
import { useModKey } from "./use-mod-key";

export function KeyHints() {
  const mod = useModKey();
  return (
    <ul className="hidden items-center gap-4 text-[12px] font-semibold text-ink-2 xl:flex" aria-label="Keyboard shortcuts">
      <li className="flex items-center gap-1.5">
        <span className="flex gap-0.5">
          <Kbd>{mod}</Kbd>
          <Kbd>K</Kbd>
        </span>
        search
      </li>
      <li className="flex items-center gap-1.5">
        <span className="flex gap-0.5">
          <Kbd>/</Kbd>
        </span>
        quick search
      </li>
      <li className="flex items-center gap-1.5">
        <span className="flex gap-0.5">
          <Kbd>{mod}</Kbd>
          <Kbd>V</Kbd>
        </span>
        paste a file
      </li>
    </ul>
  );
}
