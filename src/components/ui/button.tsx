import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export const buttonVariants = cva("btn", {
  variants: {
    variant: {
      primary: "bg-ink text-paper shadow-hard-sm",
      secondary: "bg-surface text-ink shadow-hard-sm",
      accent: "bg-cat text-on-cat shadow-hard-sm",
      ghost: "border-transparent bg-transparent shadow-none hover:border-ink",
      danger: "bg-surface text-danger border-danger shadow-hard-sm",
    },
    size: {
      sm: "h-8 px-2.5 text-[12px]",
      md: "",
      lg: "h-[46px] px-5 text-[15px] font-extrabold",
      icon: "size-9 px-0",
      "icon-sm": "size-8 px-0",
    },
  },
  defaultVariants: { variant: "secondary", size: "md" },
});

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  loading?: boolean;
}

export function Button({ className, variant, size, asChild, loading, disabled, children, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={asChild ? undefined : disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && !asChild ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden="true" />
          {children}
        </>
      ) : (
        children
      )}
    </Comp>
  );
}
