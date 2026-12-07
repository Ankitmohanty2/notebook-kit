"use client";

import { Component, Suspense, use, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/primitives";
import { LOADERS } from "@/tools/loaders";
import type { ToolComponent } from "@/tools/types";

const loaded = new Map<string, Promise<ToolComponent>>();

function loadTool(slug: string): Promise<ToolComponent> {
  let p = loaded.get(slug);
  if (!p) {
    const loader = LOADERS[slug];
    p = loader ? loader() : Promise.reject(new Error(`No implementation for ${slug}`));
    p.catch(() => loaded.delete(slug));
    loaded.set(slug, p);
  }
  return p;
}

function LoadedTool({ slug }: { slug: string }) {
  const Tool = use(loadTool(slug));
  // loadTool caches one promise per slug, so Tool keeps the same identity across renders.
  // eslint-disable-next-line react-hooks/static-components
  return <Tool slug={slug} />;
}

class ToolErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="grid min-h-[420px] place-items-center p-6 lg:h-[calc(100dvh-var(--header-height))]">
        <div role="alert" className="card max-w-md p-6 text-center">
          <p className="headline text-[22px]">This tool stopped unexpectedly</p>
          <p className="mt-2 text-[13px] text-ink-2">
            Nothing was uploaded. Reloading the page usually fixes it; if not, the tool may not support this browser.
          </p>
          <Button className="mt-4" onClick={() => window.location.reload()}>
            Reload
          </Button>
        </div>
      </div>
    );
  }
}

function WorkspaceSkeleton() {
  return (
    <div className="flex flex-col gap-3 p-4 lg:h-[calc(100dvh-var(--header-height))]" aria-busy="true" aria-label="Loading tool">
      <Skeleton className="h-10" />
      <Skeleton className="min-h-[360px] flex-1" />
    </div>
  );
}

export function ToolHost({ slug }: { slug: string }) {
  return (
    <ToolErrorBoundary>
      <Suspense fallback={<WorkspaceSkeleton />}>
        <LoadedTool slug={slug} />
      </Suspense>
    </ToolErrorBoundary>
  );
}
