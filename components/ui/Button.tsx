"use client";

import { cva, type VariantProps } from "class-variance-authority";
import { useState, type ButtonHTMLAttributes, type MouseEvent, type ReactNode } from "react";
import { cn } from "@/lib/client/cn";
import { SpinnerIcon } from "./icons";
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
    /** Shows a spinner and disables the button (e.g. while its form submits). */
    loading?: boolean;
    /** May return a promise: the button shows a spinner until it settles. */
    onClick?: (event: MouseEvent<HTMLButtonElement>) => unknown;
  };

/** Returned promises keep the button busy until they settle. */
function isPromise(value: unknown): value is Promise<unknown> {
  return typeof (value as Promise<unknown> | undefined)?.then === "function";
}

export function Button({
  variant,
  size,
  className,
  type = "button",
  tooltip,
  tooltipSide,
  loading,
  onClick,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const [running, setRunning] = useState(false);
  const busy = Boolean(loading) || running;

  const handleClick = onClick
    ? (event: MouseEvent<HTMLButtonElement>) => {
        const result = onClick(event);
        if (!isPromise(result)) return;
        setRunning(true);
        result.finally(() => setRunning(false));
      }
    : undefined;

  return (
    <MaybeTooltip content={tooltip} side={tooltipSide}>
      <button
        type={type}
        className={cn(buttonVariants({ variant, size }), busy && "[&>svg:not([data-spinner])]:hidden", className)}
        disabled={disabled || busy}
        aria-busy={busy || undefined}
        onClick={handleClick}
        {...props}
      >
        {busy && <SpinnerIcon data-spinner className="animate-spin" aria-hidden />}
        {children}
      </button>
    </MaybeTooltip>
  );
}

/** Icon-only button; `label` is required for accessibility and is the default tooltip. */
export function IconButton({ label, tooltip, size = "icon-sm", variant = "ghost", ...props }: ButtonProps & { label: string }) {
  return <Button aria-label={label} tooltip={tooltip ?? label} size={size} variant={variant} {...props} />;
}
