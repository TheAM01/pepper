"use client";

import { Select, Textarea } from "@/components/ui/fields";
import { Segmented } from "@/components/ui/Segmented";
import type { ProjectDTO, TaskType } from "@/types/api";

export const TYPE_OPTIONS = [
  { value: "task", label: "Task" },
  { value: "meeting", label: "Meeting" },
  { value: "other", label: "Other" },
] as const satisfies readonly { value: TaskType; label: string }[];

type Props = {
  type: TaskType;
  projectId: string | null;
  notes: string;
  projects: ProjectDTO[];
  onTypeChange: (type: TaskType) => void;
  onProjectChange: (projectId: string | null) => void;
  onNotesChange: (notes: string) => void;
  onNotesBlur?: () => void;
};

/** Expandable detail fields shared by the composer and existing task cards. */
export function TaskFields(props: Props) {
  const activeProjects = props.projects.filter((p) => !p.archived || p.id === props.projectId);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <Segmented ariaLabel="Task type" value={props.type} options={TYPE_OPTIONS} onChange={props.onTypeChange} />
        <Select
          aria-label="Project"
          value={props.projectId ?? ""}
          onChange={(e) => props.onProjectChange(e.target.value || null)}
          className="h-7 w-auto min-w-36 text-xs"
        >
          <option value="">No project</option>
          {activeProjects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.code} — {project.name}
            </option>
          ))}
        </Select>
      </div>
      <Textarea
        aria-label="Notes"
        placeholder="Notes…"
        rows={3}
        value={props.notes}
        onChange={(e) => props.onNotesChange(e.target.value)}
        onBlur={props.onNotesBlur}
        className="resize-y bg-bg"
      />
    </div>
  );
}
