"use client";

import { ChevronDown, ChevronRight, Clock, Home, Mail, PanelLeft, Search, Settings, Shield, Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { create } from "zustand";
import { CategoryIcon } from "@/components/ui/category-icon";
import { Kbd } from "@/components/ui/primitives";
import type { NavCategory } from "@/lib/registry/nav";
import type { CategoryId } from "@/lib/registry/types";
import { usePrefsStore, useUiStore } from "@/lib/storage/prefs-store";
import { cn } from "@/lib/utils";
import { Logo, LogoMark } from "./logo";
import { useModKey } from "./use-mod-key";

/** Category of the tool page currently open, set by the tool page itself. */
export const useActiveToolStore = create<{ category: CategoryId | null; slug: string | null }>(() => ({
  category: null,
  slug: null,
}));

const PRIMARY = [
  { href: "/", label: "Home", icon: Home },
  { href: "/recent/", label: "Recent", icon: Clock },
  { href: "/favorites/", label: "Favorites", icon: Star },
] as const;

const SECONDARY = [
  { href: "/contact/", label: "Contact", icon: Mail },
  { href: "/privacy/", label: "Privacy", icon: Shield },
  { href: "/settings/", label: "Settings", icon: Settings },
] as const;

export function Sidebar({ categories }: { categories: NavCategory[] }) {
  const pathname = usePathname();
  const collapsed = usePrefsStore((s) => s.sidebarCollapsed);
  const setCollapsed = usePrefsStore((s) => s.setSidebarCollapsed);
  const openSearch = useUiStore((s) => s.openSearch);
  const active = useActiveToolStore();
  const mod = useModKey();

  const routeCategory = categories.find((c) => pathname === `/${c.id}/`)?.id ?? null;
  const currentCategory = routeCategory ?? (pathname.startsWith("/tools/") ? active.category : null);
  const [manual, setManual] = useState<Partial<Record<CategoryId, boolean>>>({});
  const isOpen = (id: CategoryId) => manual[id] ?? id === currentCategory;

  return (
    <aside
      aria-label="Sidebar"
      className={cn(
        "hidden h-dvh shrink-0 flex-col border-e-2 border-ink bg-paper-2 lg:flex",
        collapsed ? "w-[64px]" : "w-[var(--sidebar-width)]",
      )}
    >
      <div className={cn("flex h-[var(--header-height)] shrink-0 items-center gap-2 px-3", collapsed && "justify-center px-0")}>
        {collapsed ? null : <Logo className="min-w-0 flex-1" />}
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="grid size-8 place-items-center rounded-[6px] text-ink-2 hover:bg-hover hover:text-ink"
        >
          {collapsed ? <LogoMark /> : <PanelLeft className="size-4" aria-hidden="true" />}
        </button>
      </div>

      <div className={cn("px-3 pb-2", collapsed && "px-2")}>
        <button
          type="button"
          onClick={openSearch}
          aria-label="Search everything"
          aria-keyshortcuts="Control+K Meta+K"
          className={cn(
            "field flex h-9 w-full items-center gap-2 px-2.5 text-start text-[13px] font-semibold text-ink-2 shadow-hard-sm transition-transform hover:-translate-x-px hover:-translate-y-px",
            collapsed && "justify-center px-0",
          )}
        >
          <Search className="size-4 shrink-0" aria-hidden="true" />
          {collapsed ? null : (
            <>
              <span className="flex-1 truncate">Search everything</span>
              <span className="flex gap-0.5" aria-hidden="true">
                <Kbd>{mod}</Kbd>
                <Kbd>K</Kbd>
              </span>
            </>
          )}
        </button>
      </div>

      <nav aria-label="Main" className="scrollbar-thin min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <ul className="flex flex-col gap-0.5">
          {PRIMARY.map((item) => (
            <li key={item.href}>
              <NavRow href={item.href} label={item.label} active={pathname === item.href} collapsed={collapsed}>
                <item.icon className="size-4" aria-hidden="true" />
              </NavRow>
            </li>
          ))}
        </ul>

        {collapsed ? <div className="my-3 h-px bg-line-soft" /> : <p className="label mt-5 mb-1.5 px-2 text-[10px]">Tools</p>}

        <ul className="flex flex-col gap-0.5">
          {categories.map((c) => {
            const isCurrent = c.id === currentCategory;
            const open = !collapsed && isOpen(c.id);
            return (
              <li key={c.id} data-cat={c.id}>
                <div
                  className={cn(
                    "group flex items-center rounded-[6px] border-2 border-transparent",
                    isCurrent && "border-ink bg-cat text-[#111] shadow-hard-sm",
                  )}
                >
                  <Link
                    href={`/${c.id}/`}
                    aria-current={pathname === `/${c.id}/` ? "page" : undefined}
                    title={collapsed ? `${c.label} (${c.count})` : undefined}
                    className={cn(
                      "flex h-8 min-w-0 flex-1 items-center gap-2.5 rounded-[4px] px-1.5 text-[13px] font-bold",
                      !isCurrent && "hover:bg-hover",
                      collapsed && "justify-center",
                    )}
                  >
                    <CategoryIcon category={c.id} size="xs" />
                    {collapsed ? null : (
                      <>
                        <span className="flex-1 truncate">{c.label}</span>
                        <span className="font-mono text-[10.5px] font-semibold opacity-70">{c.count}</span>
                      </>
                    )}
                  </Link>
                  {collapsed ? null : (
                    <button
                      type="button"
                      aria-label={`${open ? "Collapse" : "Expand"} ${c.label}`}
                      aria-expanded={open}
                      onClick={() => setManual((m) => ({ ...m, [c.id]: !open }))}
                      className={cn("me-0.5 grid size-6 place-items-center rounded-[4px]", !isCurrent && "hover:bg-hover")}
                    >
                      {open ? (
                        <ChevronDown className="size-3.5" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="size-3.5" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
                {open ? (
                  <ul className="my-1 ms-[15px] flex flex-col gap-0.5 border-s-2 border-line-soft ps-2">
                    {c.featured.map((t) => {
                      const href = `/tools/${t.slug}/`;
                      return (
                        <li key={t.slug}>
                          <Link
                            href={href}
                            aria-current={pathname === href ? "page" : undefined}
                            className={cn(
                              "block truncate rounded-[4px] px-2 py-1 text-[12.5px] font-semibold text-ink-2 hover:bg-hover hover:text-ink",
                              pathname === href && "bg-surface-2 text-ink",
                            )}
                          >
                            {t.name}
                          </Link>
                        </li>
                      );
                    })}
                    <li>
                      <Link
                        href={`/${c.id}/`}
                        className="block px-2 py-1 font-mono text-[10px] font-bold tracking-[0.08em] text-ink-2 uppercase hover:text-ink"
                      >
                        All {c.count} →
                      </Link>
                    </li>
                  </ul>
                ) : null}
              </li>
            );
          })}
        </ul>
      </nav>

      <div className={cn("shrink-0 border-t-2 border-ink px-3 py-3", collapsed && "px-2")}>
        <ul className="flex flex-col gap-0.5">
          {SECONDARY.map((item) => (
            <li key={item.href}>
              <NavRow href={item.href} label={item.label} active={pathname === item.href} collapsed={collapsed}>
                <item.icon className="size-4" aria-hidden="true" />
              </NavRow>
            </li>
          ))}
        </ul>
      </div>
    </aside>
  );
}

function NavRow({
  href,
  label,
  active,
  collapsed,
  children,
}: {
  href: string;
  label: string;
  active: boolean;
  collapsed: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? label : undefined}
      className={cn(
        "flex h-8 items-center gap-2.5 rounded-[6px] border-2 border-transparent px-1.5 text-[13px] font-bold",
        active ? "border-ink bg-ink text-paper" : "hover:bg-hover",
        collapsed && "justify-center",
      )}
    >
      {children}
      {collapsed ? <span className="sr-only">{label}</span> : <span>{label}</span>}
    </Link>
  );
}
