"use client";

import { Database, Monitor, Moon, PanelLeft, Sun, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { setThemePreference, ThemeDot, useThemePreference } from "@/components/layout/theme-toggle";
import { Button } from "@/components/ui/button";
import { Segmented, Toggle } from "@/components/ui/controls";
import { toast } from "@/components/ui/toast";
import { readBrowserStorageQuota, type BrowserStorageQuota } from "@/lib/storage/browser-quota";
import type { ThemePreference } from "@/lib/storage/prefs-store";
import { usePrefsStore } from "@/lib/storage/prefs-store";
import { useUserStore } from "@/lib/storage/user-store";
import { cn, formatBytes } from "@/lib/utils";

function Group({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return (
    <section className="card p-5" aria-label={title}>
      <h2 className="mb-4 flex items-center gap-2 text-[15px] font-black tracking-[-0.01em] uppercase">
        {icon}
        {title}
      </h2>
      <div className="flex flex-col gap-4">{children}</div>
    </section>
  );
}

const THEMES: { value: ThemePreference; label: ReactNode }[] = [
  {
    value: "system",
    label: (
      <span className="flex items-center justify-center gap-1.5">
        <ThemeDot mode="system" />
        <Monitor className="size-3.5" aria-hidden="true" />
        System
      </span>
    ),
  },
  {
    value: "light",
    label: (
      <span className="flex items-center justify-center gap-1.5">
        <ThemeDot mode="light" />
        <Sun className="size-3.5" aria-hidden="true" />
        Light
      </span>
    ),
  },
  {
    value: "dark",
    label: (
      <span className="flex items-center justify-center gap-1.5">
        <ThemeDot mode="dark" />
        <Moon className="size-3.5" aria-hidden="true" />
        Dark
      </span>
    ),
  },
];

export function SettingsPanel() {
  const theme = useThemePreference();
  const collapsed = usePrefsStore((s) => s.sidebarCollapsed);
  const setCollapsed = usePrefsStore((s) => s.setSidebarCollapsed);
  const { hydrated, persistent, favorites, recentTools, recentFiles, recentSearches } = useUserStore();
  const [confirming, setConfirming] = useState(false);
  const [storage, setStorage] = useState<BrowserStorageQuota | null>(null);

  const refreshStorage = useCallback(async () => {
    setStorage(await readBrowserStorageQuota());
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    let alive = true;
    void readBrowserStorageQuota().then((q) => {
      if (alive) setStorage(q);
    });
    return () => {
      alive = false;
    };
  }, [hydrated]);

  const clearAll = async () => {
    await useUserStore.getState().clearAll();
    setConfirming(false);
    await refreshStorage();
    toast.success("All local data cleared");
  };

  const usedPct =
    storage?.supported && storage.quota > 0 ? Math.min(100, Math.round((storage.usage / storage.quota) * 100)) : null;
  const available =
    storage?.supported && storage.quota > 0 ? Math.max(0, storage.quota - storage.usage) : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Group title="Appearance" icon={<Sun className="size-4" aria-hidden="true" />}>
        <div className="flex flex-col gap-1.5">
          <span id="theme-label" className="text-[12.5px] font-semibold">
            Theme
          </span>
          <Segmented label="Theme" value={theme} onChange={setThemePreference} options={THEMES} className="max-w-sm" />
          <p className="text-[11.5px] text-ink-3">System follows your device’s light or dark setting.</p>
        </div>
      </Group>

      <Group title="Layout" icon={<PanelLeft className="size-4" aria-hidden="true" />}>
        <Toggle
          checked={collapsed}
          onChange={setCollapsed}
          label="Collapse sidebar"
          description="Show only category icons on large screens."
        />
      </Group>

      <Group title="Data in this browser" icon={<Database className="size-4" aria-hidden="true" />}>
        <p className="text-[12.5px] text-ink-2">
          {hydrated
            ? persistent
              ? "Favorites and history are saved in this browser’s IndexedDB. Nothing is sent to a server."
              : "This browser blocks IndexedDB, so favorites and history last only until you close the tab."
            : "Checking storage…"}
        </p>
        <div className="card-flat flex flex-col gap-2 border-2 border-ink px-3 py-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <span className="label text-[9.5px]">Browser storage (this site)</span>
            {hydrated && storage?.supported ? (
              <span className="font-mono text-[13px] font-semibold">
                {formatBytes(storage.usage)} used · {formatBytes(available!)} free
              </span>
            ) : hydrated && storage && !storage.supported ? (
              <span className="text-[12px] text-ink-3">Estimate not available in this context</span>
            ) : (
              <span className="font-mono text-[13px] text-ink-3">…</span>
            )}
          </div>
          {hydrated && storage?.supported ? (
            <>
              <div
                className="h-4 border-2 border-ink bg-paper"
                role="meter"
                aria-valuemin={0}
                aria-valuemax={storage.quota}
                aria-valuenow={storage.usage}
                aria-label={`${formatBytes(storage.usage)} of ${formatBytes(storage.quota)} used`}
              >
                <div
                  className={cn("h-full bg-ink transition-[width] duration-300", usedPct! >= 90 && "bg-danger")}
                  style={{ width: `${usedPct}%` }}
                />
              </div>
              <p className="font-mono text-[11.5px] text-ink-3">
                {usedPct}% of {formatBytes(storage.quota)} quota · includes IndexedDB, caches and other stored data
              </p>
            </>
          ) : null}
        </div>
        <dl className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Favorites", favorites.length],
            ["Tools", recentTools.length],
            ["Files", recentFiles.length],
            ["Searches", recentSearches.length],
          ].map(([label, n]) => (
            <div key={label} className="card-flat px-3 py-2">
              <dt className="label text-[9.5px]">{label}</dt>
              <dd className="font-mono text-[20px] font-semibold">{hydrated ? n : "–"}</dd>
            </div>
          ))}
        </dl>
        <p className="text-[11.5px] text-ink-3">For files, only the name, size and type are kept — never the contents.</p>
        {confirming ? (
          <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm clearing data">
            <span className="text-[12.5px] font-bold">Delete all favorites and history?</span>
            <Button variant="danger" size="sm" onClick={clearAll}>
              Yes, clear everything
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button variant="secondary" size="sm" className="self-start" onClick={() => setConfirming(true)}>
            <Trash2 className="size-3.5" aria-hidden="true" />
            Clear all local data
          </Button>
        )}
      </Group>
    </div>
  );
}
