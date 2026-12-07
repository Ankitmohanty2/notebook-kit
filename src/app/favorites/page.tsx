import type { Metadata } from "next";
import { ClearHistoryButton } from "@/components/discovery/history-actions";
import { FavoritesPanel } from "@/components/discovery/user-tools";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";

export const metadata: Metadata = {
  title: "Favorites",
  description: "Your pinned tools. Favorites are stored only in this browser.",
  alternates: { canonical: "/favorites/" },
};

export default function FavoritesPage() {
  return (
    <>
      <PageHeader>
        <span className="label">Favorites</span>
      </PageHeader>
      <PageScroll>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="display text-[44px] sm:text-[56px]">Favorites</h1>
            <p className="mt-2 max-w-xl text-[14px] text-ink-2">
              Tools you starred, in the order you added them. Stored in this browser only.
            </p>
          </div>
          <ClearHistoryButton target="favorites" />
        </div>
        <div className="mt-8">
          <FavoritesPanel columns={3} emptyClassName="max-w-md" />
        </div>
      </PageScroll>
    </>
  );
}
