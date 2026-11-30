"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconButton } from "./Button";
import { CloseIcon } from "./icons";

type Props = { open: boolean; title: string; description?: string; onClose: () => void; children: ReactNode };

/** Native <dialog> modal (focus trap + Esc handled by the browser). */
export function Modal({ open, title, description, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-xl border border-border bg-popover p-0 text-popover-foreground shadow-popover backdrop:bg-foreground/30 backdrop:backdrop-blur-sm open:animate-scale-in"
    >
      <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
        <div>
          <h2 className="font-heading text-base font-semibold tracking-tight">{title}</h2>
          {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
        </div>
        <IconButton label="Close" onClick={onClose}>
          <CloseIcon />
        </IconButton>
      </div>
      <div className="p-5">{open && children}</div>
    </dialog>
  );
}
