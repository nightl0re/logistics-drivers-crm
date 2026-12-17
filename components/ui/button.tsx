import { Slot } from "radix-ui";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils/cn";

export const buttonVariants = cva(
  "pressable inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap font-medium select-none disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        // The single "click me" color. Pill shape is the primary-action signal.
        primary: "rounded-full bg-accent text-accent-ink hover:bg-accent-hover",
        secondary:
          "rounded-control border border-hairline-strong bg-surface text-ink hover:border-muted",
        ghost: "rounded-control text-body hover:bg-surface-strong hover:text-ink",
        danger: "rounded-control border border-danger/40 bg-surface text-danger hover:bg-danger-soft",
      },
      size: {
        sm: "h-8 px-3 text-caption",
        md: "h-10 px-4 text-dense",
        lg: "h-11 px-6 text-[15px]",
        icon: "size-10",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "secondary", size: "md" },
  },
);

type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot.Root : "button";
  return <Comp className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}
