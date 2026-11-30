"use client";

import { useRef, useState, type FocusEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { ChevronIcon } from "@/components/ui/icons";
import { cn } from "@/lib/client/cn";
import type { TaskCreate } from "@/lib/validation/schemas";
import type { ProjectDTO, TaskBucket, TaskType } from "@/types/api";
import { DeadlinePicker } from "./DeadlinePicker";
import { TaskFields } from "./TaskFields";

type Props = {
  projects: ProjectDTO[];
  bucket?: TaskBucket;
  placeholder?: string;
  /** Resolves to `true` on success; the draft is kept on failure. */
  onCreate: (input: TaskCreate) => Promise<boolean>;
};

const EMPTY = { title: "", dueMs: null as number | null, type: "task" as TaskType, projectId: null as string | null, notes: "" };

/**
 * Plain text box at the bottom of the list. On focus it grows into a full
 * card with deadline controls and an expandable details section.
 */
export function TaskComposer({ projects, bucket = "today", placeholder = "Add a task…", onCreate }: Props) {
  const [draft, setDraft] = useState(EMPTY);
  const [active, setActive] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [pending, setPending] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const patch = (next: Partial<typeof EMPTY>) => setDraft((d) => ({ ...d, ...next }));

  const onBlur = (event: FocusEvent<HTMLFormElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    if (!draft.title.trim() && !draft.notes.trim()) {
      setActive(false);
      setExpanded(false);
    }
  };

  const submit = async (event?: FormEvent) => {
    event?.preventDefault();
    const title = draft.title.trim();
    if (!title || pending) return;
    setPending(true);
    const ok = await onCreate({
      title,
      bucket,
      type: draft.type,
      projectId: draft.projectId,
      notes: draft.notes,
      dueAt: draft.dueMs ? new Date(Date.now() + draft.dueMs) : null,
    });
    setPending(false);
    if (!ok) return;
    setDraft(EMPTY);
    setExpanded(false);
    inputRef.current?.focus();
  };

  return (
    <form
      onSubmit={submit}
      onFocus={() => setActive(true)}
      onBlur={onBlur}
      onKeyDown={(e) => e.key === "Escape" && (e.target as HTMLElement).blur()}
      className={cn(
        "field-within border transition-colors",
        active ? "border-line-strong bg-surface" : "border-dashed border-line bg-transparent",
      )}
    >
      <div className="flex items-center gap-3 px-5">
        <input
          ref={inputRef}
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-14 min-w-0 flex-1 bg-transparent text-sm placeholder:text-faint"
        />
        {active && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-label={expanded ? "Hide details" : "Show details"}
            className="flex size-8 items-center justify-center text-muted hover:text-fg"
          >
            <ChevronIcon open={expanded} />
          </button>
        )}
      </div>

      {active && (
        <div className="flex flex-col gap-5 border-t border-line px-5 pb-5 pt-4">
          {expanded && (
            <TaskFields
              type={draft.type}
              projectId={draft.projectId}
              notes={draft.notes}
              projects={projects}
              onTypeChange={(type) => patch({ type })}
              onProjectChange={(projectId) => patch({ projectId })}
              onNotesChange={(notes) => patch({ notes })}
            />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <DeadlinePicker selectedMs={draft.dueMs} onPick={(dueMs) => patch({ dueMs })} />
            <Button type="submit" variant="solid" size="sm" disabled={!draft.title.trim() || pending}>
              Add ↵
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
