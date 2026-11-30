"use client";

import { useEffect } from "react";
import { CloseIcon } from "./icons";

/** Bottom-centred dismissible message. Auto-dismisses after 5s. */
export function Toast({ message, onDismiss }: { message: string; onDismiss: () => void }) {
  useEffect(() => {
    const id = window.setTimeout(onDismiss, 5000);
    return () => window.clearTimeout(id);
  }, [message, onDismiss]);

  return (
    <div
      role="status"
      className="fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-3 border border-line-strong bg-surface px-4 py-3 text-sm shadow-[4px_4px_0_0_var(--line)]"
    >
      <span className="flex-1">{message}</span>
      <button type="button" aria-label="Dismiss" onClick={onDismiss} className="text-muted hover:text-fg">
        <CloseIcon />
      </button>
    </div>
  );
}
