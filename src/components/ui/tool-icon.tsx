import { ICONS } from "@/lib/registry/icons.generated";
import type { CategoryId } from "@/lib/registry/types";
import { cn } from "@/lib/utils";

const TILE_SIZES = {
  xs: "size-4 rounded-[3px] border-[1.5px] [&>svg]:size-2.5",
  sm: "size-6 rounded-[4px] border-2 [&>svg]:size-3.5",
  md: "size-8 rounded-[5px] border-2 [&>svg]:size-4",
  lg: "size-10 rounded-[6px] border-2 [&>svg]:size-5",
  xl: "size-14 rounded-[8px] border-2 [&>svg]:size-7",
} as const;

interface ToolIconProps {
  icon: string;
  category: CategoryId;
  size?: keyof typeof TILE_SIZES;
  className?: string;
}

/** Category-coloured square tile with a Lucide icon, the reference's core visual unit. */
export function ToolIcon({ icon, category, size = "md", className }: ToolIconProps) {
  const Icon = ICONS[icon] ?? ICONS["box"] ?? ICONS["file-text"];
  return (
    <span
      data-cat={category}
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center border-ink bg-cat text-[#111]",
        TILE_SIZES[size],
        className,
      )}
    >
      {Icon ? <Icon strokeWidth={2.25} /> : null}
    </span>
  );
}

export function LucideByName({ name, className }: { name: string; className?: string }) {
  const Icon = ICONS[name];
  return Icon ? <Icon className={className} aria-hidden="true" /> : null;
}
