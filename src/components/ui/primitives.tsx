import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Kbd({ className, ...props }: ComponentProps<"kbd">) {
  return <kbd className={cn("kbd", className)} {...props} />;
}

export function Label({ className, ...props }: ComponentProps<"span">) {
  return <span className={cn("label", className)} {...props} />;
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return <input className={cn("field h-9 w-full px-2.5 text-[13.5px]", className)} {...props} />;
}

export function Textarea({ className, ...props }: ComponentProps<"textarea">) {
  return (
    <textarea
      spellCheck={false}
      className={cn("field scrollbar-thin w-full resize-y p-3 font-mono text-[13px] leading-relaxed", className)}
      {...props}
    />
  );
}

export function Select({ className, children, ...props }: ComponentProps<"select">) {
  return (
    <select className={cn("field h-9 w-full px-2 text-[13px] font-semibold", className)} {...props}>
      {children}
    </select>
  );
}

/** Format tag shown on tool cards, e.g. "JSON". */
export function FormatTag({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "rounded-[3px] border-[1.5px] border-ink px-1 font-mono text-[9.5px] leading-4 font-black uppercase",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("inline-block size-4 animate-spin rounded-full border-2 border-ink border-t-transparent", className)}
    />
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden="true" className={cn("animate-pulse rounded-[6px] bg-surface-2", className)} />;
}

/** Section heading with the trailing 2px rule used throughout the reference. */
export function SectionHeading({
  id,
  children,
  action,
  className,
}: {
  id?: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4 flex items-end gap-4", className)}>
      <h2 id={id} className="text-[24px] leading-none font-black tracking-[-0.03em] uppercase">
        {children}
      </h2>
      <span className="mb-1 h-0.5 flex-1 bg-ink" aria-hidden="true" />
      {action}
    </div>
  );
}

export function EmptyState({
  title,
  children,
  className,
}: {
  title: string;
  children?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "stripes rounded-[10px] border-2 border-dashed border-line-mid px-5 py-6 text-left",
        className,
      )}
    >
      <p className="text-[15px] font-black uppercase tracking-[-0.01em]">{title}</p>
      {children ? <div className="mt-1.5 max-w-prose text-[13px] text-ink-2">{children}</div> : null}
    </div>
  );
}
