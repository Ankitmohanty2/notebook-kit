import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Footer } from "./footer";

/** Scrollable main region with the standard content width and footer. */
export function PageScroll({
  children,
  footer = true,
  contained = true,
  className,
}: {
  children: ReactNode;
  footer?: boolean;
  contained?: boolean;
  className?: string;
}) {
  return (
    <main id="main" tabIndex={-1} className="scrollbar-thin min-h-0 flex-1 overflow-y-auto outline-none">
      {contained ? (
        <div className={cn("mx-auto w-full max-w-[1180px] px-4 pt-6 sm:px-6 lg:px-8 lg:pt-8", className)}>{children}</div>
      ) : (
        children
      )}
      {footer ? <Footer /> : <div className="h-20 lg:hidden" />}
    </main>
  );
}
