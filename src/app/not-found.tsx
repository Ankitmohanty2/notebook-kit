import Link from "next/link";
import { PageHeader } from "@/components/layout/page-header";
import { PageScroll } from "@/components/layout/page-scroll";
import { SearchButton } from "@/components/search/search-button";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <>
      <PageHeader>
        <span className="label">Not found</span>
      </PageHeader>
      <PageScroll>
        <div className="mx-auto flex max-w-lg flex-col items-center py-16 text-center">
          <p className="font-mono text-[13px] font-bold text-ink-3">404</p>
          <h1 className="display mt-2 text-[44px] sm:text-[56px]">Page not found</h1>
          <p className="mt-3 text-[14px] text-ink-2">
            That page or tool doesn’t exist. It may have moved, or the link may be mistyped.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <SearchButton />
            <Button asChild variant="secondary">
              <Link href="/">Go home</Link>
            </Button>
          </div>
        </div>
      </PageScroll>
    </>
  );
}
