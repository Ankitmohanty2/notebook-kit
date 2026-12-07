import { Skeleton } from "@/components/ui/primitives";
import { PageHeader } from "./page-header";

/** Fallback shaped like a page: header bar plus a content block, to avoid layout shift. */
export function PageSkeleton({ variant }: { variant: "tool" | "category" }) {
  return (
    <>
      <PageHeader>
        <Skeleton className="size-8" />
        <Skeleton className="h-5 w-40" />
      </PageHeader>
      <div className="min-h-0 flex-1 overflow-hidden" aria-busy="true" aria-label="Loading">
        {variant === "tool" ? (
          <div className="flex h-full">
            <div className="flex-1 p-4">
              <Skeleton className="h-full min-h-[420px]" />
            </div>
            <div className="hidden w-[300px] border-s-2 border-ink p-4 lg:block">
              <Skeleton className="h-40" />
            </div>
          </div>
        ) : (
          <div className="mx-auto w-full max-w-[1180px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8">
            <Skeleton className="h-[230px]" />
          </div>
        )}
      </div>
    </>
  );
}
