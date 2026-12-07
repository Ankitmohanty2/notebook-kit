import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { LocalBadge } from "./local-badge";
import { Logo } from "./logo";
import { ThemeToggle } from "./theme-toggle";

interface PageHeaderProps {
  children?: ReactNode;
  actions?: ReactNode;
  privacy?: "local" | "network";
  className?: string;
}

/** Top bar for every page: page-specific content on the left, actions + privacy + theme on the right. */
export function PageHeader({ children, actions, privacy = "local", className }: PageHeaderProps) {
  return (
    <header
      className={cn(
        "flex h-[var(--header-height)] shrink-0 items-center gap-3 border-b-2 border-ink bg-paper px-3 sm:px-4",
        className,
      )}
    >
      <Logo compact className="lg:hidden" />
      <div className="flex min-w-0 flex-1 items-center gap-3">{children}</div>
      <div className="flex shrink-0 items-center gap-2">
        {actions}
        <LocalBadge mode={privacy} />
        <ThemeToggle />
      </div>
    </header>
  );
}
