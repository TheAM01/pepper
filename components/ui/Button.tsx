import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/client/cn";
import { MaybeTooltip, type TooltipSide } from "./Tooltip";

export const buttonVariants = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium transition-colors",
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0",
  ],
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground shadow-sm hover:bg-primary/90",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline: "border border-input bg-card shadow-xs hover:bg-accent hover:text-accent-foreground",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        highlight: "bg-highlight text-highlight-foreground shadow-sm hover:bg-highlight/90",
        destructive: "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-8 px-3 text-xs",
        default: "h-9 px-4",
        lg: "h-10 px-5",
        icon: "size-9",
        "icon-sm": "size-8",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    /** Hover/focus explanation of what the button does. */
    tooltip?: ReactNode;
    tooltipSide?: TooltipSide;
  };

export function Button({ variant, size, className, type = "button", tooltip, tooltipSide, ...props }: ButtonProps) {
  return (
    <MaybeTooltip content={tooltip} side={tooltipSide}>
      <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
    </MaybeTooltip>
  );
}

/** Icon-only button; `label` is required for accessibility and is the default tooltip. */
export function IconButton({ label, tooltip, size = "icon-sm", variant = "ghost", ...props }: ButtonProps & { label: string }) {
  return <Button aria-label={label} tooltip={tooltip ?? label} size={size} variant={variant} {...props} />;
}
