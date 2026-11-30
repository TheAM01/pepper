"use client";

import { useEffect, useRef, useState } from "react";
import { Card, SectionHeader } from "@/components/ui/Card";
import { api } from "@/lib/client/api";

const SAVE_DELAY_MS = 700;

type Status = "saved" | "dirty" | "saving" | "error";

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

  const label = { saved: "Saved", dirty: "Editing", saving: "Saving…", error: "Not saved" }[status];

  return (
    <Card className="field-within flex flex-col p-4">
      <SectionHeader title="Notes">
        <span className="font-mono text-[11px] text-muted">{label}</span>
      </SectionHeader>
      <textarea
        value={content}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Jot things down…"
        aria-label="Notes"
        spellCheck
        className="min-h-64 w-full resize-y bg-transparent font-mono text-[13px] leading-relaxed placeholder:text-faint"
      />
    </Card>
  );
}
