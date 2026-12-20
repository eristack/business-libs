import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/cn";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-sm border font-mono text-[13px] uppercase tracking-[0.06em] transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-neutral disabled:pointer-events-none disabled:opacity-50",
  {
    variants: {
      variant: {
        primary:
          "border-foreground bg-foreground text-neutral hover:border-[var(--brand-primary-action)] hover:bg-[var(--brand-primary-action)] hover:text-on-primary",
        accent:
          "border-[var(--brand-primary-action)] bg-[var(--brand-primary-action)] text-on-primary hover:underline",
        outline:
          "border-foreground bg-transparent text-foreground hover:bg-foreground hover:text-neutral",
        link: "h-auto border-transparent bg-transparent p-0 text-[var(--brand-primary)] underline underline-offset-[3px] hover:text-foreground normal-case tracking-normal",
        default:
          "border-foreground bg-foreground text-neutral hover:border-[var(--brand-primary-action)] hover:bg-[var(--brand-primary-action)] hover:text-on-primary",
        ghost:
          "border-transparent bg-transparent text-foreground hover:underline normal-case",
        secondary:
          "border-border bg-transparent text-foreground hover:bg-foreground hover:text-neutral",
      },
      size: {
        md: "h-11 px-5",
        sm: "h-9 px-4 text-[12px]",
        lg: "h-11 px-5",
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
    variant === "default" ? "primary" : variant === "ghost" ? "link" : variant;
  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant: resolvedVariant, size, className }))}
      {...props}
    />
  );
}

export { Button, buttonVariants };