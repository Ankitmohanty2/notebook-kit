import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { SettingsPanel } from "@/components/settings/settings-panel";
import { SITE } from "@/config/site";
import { implementedCount, TOTAL_TOOLS } from "@/lib/registry";

export const metadata: Metadata = {
  title: "Settings",
  description: `Theme, layout and local data settings for ${SITE.name}.`,
  alternates: { canonical: "/settings/" },
};

export default function SettingsPage() {
  return (
    <>
      <PageHeader>
        <span className="label">Settings</span>
      </PageHeader>
      <PageScroll>
        <h1 className="display text-[44px] sm:text-[56px]">Settings</h1>
        <p className="mt-2 max-w-xl text-[14px] text-ink-2">
          Preferences are saved in this browser. There is no account to sync them to.
        </p>
        <div className="mt-8">
          <SettingsPanel />
        </div>
        <p className="mt-8 font-mono text-[11px] text-ink-3">
          {SITE.name} · {implementedCount()} of {TOTAL_TOOLS} catalogued tools working
        </p>
      </PageScroll>
    </>
  );
}
