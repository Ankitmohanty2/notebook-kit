import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 28 28" className={cn("size-6 shrink-0", className)} aria-hidden="true">
      <rect x="5" y="2.5" width="20" height="23" rx="3" fill="var(--yellow)" stroke="var(--ink)" strokeWidth="2" />
      <path d="M8 2.5h2v23H8a3 3 0 0 1-3-3v-17a3 3 0 0 1 3-3Z" fill="var(--ink)" />
      <path d="M19 2.5h4v7.5l-2-1.6-2 1.6Z" fill="var(--coral)" stroke="var(--ink)" strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M13.5 13h7M13.5 17h5" stroke="var(--ink)" strokeWidth="2" strokeLinecap="round" />
      {[8, 14, 20].map((cy) => (
        <circle key={cy} cx="5" cy={cy} r="1.7" fill="var(--paper)" stroke="var(--ink)" strokeWidth="1.4" />
      ))}
    </svg>
  );
}

export function Logo({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Notebook Kit: home"
      className={cn("flex items-center gap-2 rounded-[4px] text-ink", className)}
    >
      <LogoMark />
      {compact ? null : (
        <span className="text-[15px] leading-none font-black tracking-[-0.04em] whitespace-nowrap uppercase">
          Notebook Kit
        </span>
      )}
    </Link>
  );
}
