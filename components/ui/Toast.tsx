"use client";

import { useEffect } from "react";
import { IconButton } from "./Button";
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
      className="fixed bottom-4 left-1/2 z-[60] flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 animate-fade-in items-center gap-3 rounded-xl border border-border bg-popover py-2 pl-4 pr-2 text-sm shadow-popover"
    >
      <span className="size-2 shrink-0 rounded-full bg-destructive" aria-hidden />
      <span className="flex-1">{message}</span>
      <IconButton label="Dismiss" onClick={onDismiss}>
        <CloseIcon />
      </IconButton>
    </div>
  );
}
