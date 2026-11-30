"use client";

import { useEffect, useRef, useState } from "react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Tooltip } from "@/components/ui/Tooltip";
import { api } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";

const SAVE_DELAY_MS = 700;

type Status = "saved" | "dirty" | "saving" | "error";

const STATUS: Record<Status, { label: string; dot: string }> = {
  saved: { label: "Saved", dot: "bg-success" },
  dirty: { label: "Editing", dot: "bg-muted-foreground" },
  saving: { label: "Saving…", dot: "bg-primary animate-pulse" },
  error: { label: "Not saved", dot: "bg-destructive" },
};

/** Autosaving quick-notes pad, shared across days. */
export function Scratchpad({ initial }: { initial: string }) {
  const [content, setContent] = useState(initial);
  const [status, setStatus] = useState<Status>("saved");
  const timer = useRef<number | null>(null);
  const latest = useRef(content);

  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
  }, []);

  const save = async (value: string) => {
    setStatus("saving");
    try {
      await api.put("/api/notes", { content: value });
      setStatus(latest.current === value ? "saved" : "dirty");
    } catch {
      setStatus("error");
    }
  };

  const onChange = (value: string) => {
    setContent(value);
    latest.current = value;
    setStatus("dirty");
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => save(value), SAVE_DELAY_MS);
  };

  return (
    <Card className="flex flex-col transition-[border-color,box-shadow] focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/15">
      <CardHeader
        title="Notes"
        action={
          <Tooltip content="Notes save automatically as you type and are kept across days">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className={cn("size-1.5 rounded-full", STATUS[status].dot)} aria-hidden />
              {STATUS[status].label}
            </span>
          </Tooltip>
        }
      />
      <textarea
        value={content}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot things down…"
        aria-label="Notes"
        spellCheck
        className="min-h-64 w-full resize-y rounded-b-xl bg-transparent px-5 py-4 font-mono text-[13px] leading-relaxed placeholder:text-muted-foreground/70"
      />
    </Card>
  );
}
