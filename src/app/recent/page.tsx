import type { Metadata } from "next";
import { ClearHistoryButton } from "@/components/discovery/history-actions";
import { RecentFilesPanel, RecentToolsGrid } from "@/components/discovery/user-tools";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { SectionHeading } from "@/components/ui/primitives";

export const metadata: Metadata = {
  title: "Recent",
  description: "Tools and files you opened recently. History is stored only in this browser.",
  alternates: { canonical: "/recent/" },
};

export default function RecentPage() {
  return (
    <>
      <PageHeader>
        <span className="label">Recent</span>
      </PageHeader>
      <PageScroll>
        <h1 className="display text-[44px] sm:text-[56px]">Recent</h1>
        <p className="mt-2 max-w-xl text-[14px] text-ink-2">
          What you opened lately. This list lives in your browser’s storage and never leaves this device.
        </p>
        <section aria-labelledby="recent-tools-h" className="mt-10">
          <SectionHeading id="recent-tools-h" action={<ClearHistoryButton target="tools" />}>
            Tools
          </SectionHeading>
          <RecentToolsGrid />
        </section>
        <section aria-labelledby="recent-files-h" className="mt-12">
          <SectionHeading id="recent-files-h" action={<ClearHistoryButton target="files" />}>
            Files
          </SectionHeading>
          <p className="mb-3 text-[12.5px] text-ink-3">
            Only the file name, size and detected type are remembered. File contents are never stored.
          </p>
          <RecentFilesPanel limit={24} />
        </section>
      </PageScroll>
    </>
  );
}
