"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { CloseIcon } from "./icons";

type Props = { open: boolean; title: string; onClose: () => void; children: ReactNode };

/** Native <dialog> modal (focus trap + Esc handled by the browser). */
export function Modal({ open, title, onClose, children }: Props) {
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
      className="m-auto w-[calc(100%-2rem)] max-w-2xl border border-line-strong bg-surface p-0 text-fg backdrop:bg-fg/40"
    >
      <div className="flex items-center justify-between border-b border-line px-5 py-3">
        <h2 className="eyebrow">{title}</h2>
        <button type="button" aria-label="Close" onClick={onClose} className="text-muted hover:text-fg">
          <CloseIcon />
        </button>
      </div>
      <div className="p-5">{open && children}</div>
    </dialog>
  );
}
