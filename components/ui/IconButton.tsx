import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/client/cn";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  active?: boolean;
};

/** Square icon-only button. `label` is required for accessibility. */
export function IconButton({ label, active, className, type = "button", ...props }: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex size-8 shrink-0 items-center justify-center border transition-colors",
        "disabled:pointer-events-none disabled:opacity-40",
        active
          ? "border-fg bg-fg text-bg"
          : "border-line text-fg hover:border-line-strong",
        className,
      )}
      {...props}
    />
  );
}
