"use client";

import { useRef, useState, type FocusEvent, type FormEvent } from "react";
import { Button, IconButton } from "@/components/ui/Button";
import { ChevronDownIcon, PlusIcon } from "@/components/ui/icons";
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
 * Dashed "add" row. On focus it grows into a full card with deadline
 * controls and an expandable details section.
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
    // The task shows up in the list right away, so clear the composer now and
    // put the draft back only if saving fails.
    const submitted = draft;
    setDraft(EMPTY);
    setExpanded(false);
    inputRef.current?.focus();
    const ok = await onCreate({
      title,
      bucket,
      type: submitted.type,
      projectId: submitted.projectId,
      notes: submitted.notes,
      dueAt: submitted.dueMs ? new Date(Date.now() + submitted.dueMs) : null,
    });
    setPending(false);
    if (!ok) setDraft(submitted);
  };

  return (
    <form
      onSubmit={submit}
      onFocus={() => setActive(true)}
      onBlur={onBlur}
      onKeyDown={(e) => e.key === "Escape" && (e.target as HTMLElement).blur()}
      className={cn(
        "rounded-xl border transition-all",
        active
          ? "border-ring bg-card shadow-card ring-3 ring-ring/15"
          : "border-dashed border-border bg-card/40 hover:border-primary/40 hover:bg-card",
      )}
    >
      <div className="flex items-center gap-3 px-5">
        <PlusIcon className={cn("size-4 shrink-0 transition-colors", active ? "text-primary" : "text-muted-foreground")} />
        <input
          ref={inputRef}
          value={draft.title}
          onChange={(e) => patch({ title: e.target.value })}
          placeholder={placeholder}
          aria-label={placeholder}
          className="h-14 min-w-0 flex-1 bg-transparent text-sm placeholder:text-muted-foreground/80"
        />
        {active && (
          <IconButton
            label={expanded ? "Hide details" : "Show details"}
            tooltip={expanded ? "Hide type, project and notes" : "Add type, project and notes"}
            onClick={() => setExpanded((v) => !v)}>
            <ChevronDownIcon className={cn("transition-transform", expanded && "rotate-180")} />
          </IconButton>
        )}
      </div>

      {active && (
        <div className="animate-fade-in space-y-5 border-t border-border px-5 pb-5 pt-4">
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
            <Button type="submit" size="sm" loading={pending} disabled={!draft.title.trim()} tooltip={`Add to ${bucket === "tomorrow" ? "the To do" : "today's"} list (Enter)`}>
              Add task
            </Button>
          </div>
        </div>
      )}
    </form>
  );
}
