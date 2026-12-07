"use client";

import { Clock, Home, LayoutGrid, Search, Settings, X } from "lucide-react";
import { Dialog } from "radix-ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CategoryIcon } from "@/components/ui/category-icon";
import type { NavCategory } from "@/lib/registry/nav";
import { useUiStore } from "@/lib/storage/prefs-store";
import { cn } from "@/lib/utils";

export function MobileTabBar({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname();
  const openSearch = useUiStore((s) => s.openSearch);
  const browseOpen = useUiStore((s) => s.browseOpen);
  const setBrowseOpen = useUiStore((s) => s.setBrowseOpen);

  const tab = (href: string, label: string, Icon: typeof Home) => (
    <Link
      href={href}
      aria-current={pathname === href ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold",
        pathname === href ? "text-ink" : "text-ink-3",
      )}
    >
      <Icon className="size-5" aria-hidden="true" />
      {label}
    </Link>
  );

  return (
    <>
      <nav
        aria-label="Mobile"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 border-t-2 border-ink bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        {tab("/", "Home", Home)}
        <button
          type="button"
          onClick={() => setBrowseOpen(true)}
          aria-expanded={browseOpen}
          className="flex flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-bold text-ink-3"
        >
          <LayoutGrid className="size-5" aria-hidden="true" />
          Browse
        </button>
        <div className="flex flex-1 items-center justify-center">
          <button
            type="button"
            onClick={openSearch}
            aria-label="Search tools"
            className="grid size-11 -translate-y-1 place-items-center rounded-[8px] border-2 border-ink bg-yellow text-[#111] shadow-hard-sm"
          >
            <Search className="size-5" aria-hidden="true" />
          </button>
        </div>
        {tab("/recent/", "Recent", Clock)}
        {tab("/settings/", "Settings", Settings)}
      </nav>

      <Dialog.Root open={browseOpen} onOpenChange={setBrowseOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 lg:hidden" />
          <Dialog.Content className="anim-sheet fixed inset-x-0 bottom-0 z-50 max-h-[80dvh] overflow-y-auto rounded-t-[14px] border-2 border-b-0 border-ink bg-paper p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:hidden">
            <div className="mb-3 flex items-center justify-between">
              <Dialog.Title className="headline text-[22px]">Browse</Dialog.Title>
              <Dialog.Close aria-label="Close" className="btn size-8 bg-surface px-0">
                <X className="size-4" aria-hidden="true" />
              </Dialog.Close>
            </div>
            <Dialog.Description className="sr-only">Choose a tool category</Dialog.Description>
            <ul className="grid grid-cols-2 gap-2">
              {categories.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/${c.id}/`}
                    onClick={() => setBrowseOpen(false)}
                    className="card press flex items-center gap-2.5 p-2.5"
                  >
                    <CategoryIcon category={c.id} size="md" />
                    <span className="min-w-0 flex-1 truncate text-[13px] font-extrabold uppercase">{c.label}</span>
                    <span className="font-mono text-[11px] text-ink-3">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
