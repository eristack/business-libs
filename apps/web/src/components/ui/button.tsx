import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border text-sm font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-neutral disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "border-[var(--brand-primary-action)] bg-[var(--brand-primary-action)] text-on-primary hover:brightness-110",
        accent:
          "border-[var(--brand-primary-action)] bg-[var(--brand-primary-action)] text-on-primary hover:brightness-110",
        outline:
          "border-border bg-transparent text-foreground hover:bg-surface hover:border-foreground/20",
        link: "h-auto border-transparent bg-transparent p-0 text-[var(--accent-text)] underline underline-offset-[3px] hover:text-foreground",
        default:
          "border-[var(--brand-primary-action)] bg-[var(--brand-primary-action)] text-on-primary hover:brightness-110",
        ghost: "border-transparent bg-transparent text-foreground hover:bg-surface",
        secondary:
          "border-border bg-surface text-foreground hover:bg-surface-raised",
      },
      size: {
        md: "h-11 px-5",
        sm: "h-9 px-4 text-[13px]",
        lg: "h-11 px-6",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

function Button({
  className,
  variant,
  size,
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean;
  }) {
  const Comp = asChild ? Slot : "button";
  const resolvedVariant =
    variant === "default" ? "primary" : variant === "ghost" ? "ghost" : variant;
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant: resolvedVariant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };