import {
  Braces,
  Briefcase,
  Calculator,
  Clapperboard,
  Database,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  type LucideIcon,
  Megaphone,
  Palette,
  ShieldCheck,
  Type,
} from "lucide-react";
import type { CategoryId } from "@/lib/registry/types";
import { cn } from "@/lib/utils";

export const CATEGORY_ICONS: Record<CategoryId, LucideIcon> = {
  images: ImageIcon,
  pdf: FileText,
  data: Database,
  developer: Braces,
  text: Type,
  design: Palette,
  files: FolderOpen,
  utilities: Calculator,
  business: Briefcase,
  social: Megaphone,
  security: ShieldCheck,
  media: Clapperboard,
};

const SIZES = {
  xs: "size-[18px] rounded-[4px] border-[1.5px] [&>svg]:size-3",
  sm: "size-6 rounded-[4px] border-2 [&>svg]:size-3.5",
  md: "size-8 rounded-[5px] border-2 [&>svg]:size-4",
  lg: "size-10 rounded-[6px] border-2 [&>svg]:size-5",
} as const;

export function CategoryIcon({
  category,
  size = "sm",
  className,
}: {
  category: CategoryId;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const Icon = CATEGORY_ICONS[category];
  return (
    <span
      data-cat={category}
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center border-ink bg-cat text-[#111]", SIZES[size], className)}
    >
      <Icon strokeWidth={2.25} />
    </span>
  );
}
