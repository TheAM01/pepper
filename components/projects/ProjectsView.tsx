"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { PageBody, PageHeader } from "@/components/layout/Page";
import { Badge } from "@/components/ui/Badge";
import { Button, IconButton } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/fields";
import { EditIcon, PlusIcon, ProjectsIcon, TrashIcon } from "@/components/ui/icons";
import { EmptyState, ErrorNote, Loading } from "@/components/ui/states";
import { api, fetcher } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import { isOptimistic, optimisticRowClass, tempId } from "@/lib/client/optimistic";
import type { ProjectDTO } from "@/types/api";

const KEY = "/api/projects";
const DOTS = ["bg-chart-1", "bg-chart-2", "bg-chart-3", "bg-chart-4", "bg-chart-5"];

export function ProjectsView() {
  const { data: projects, mutate } = useSWR<ProjectDTO[]>(KEY, fetcher);
  const [error, setError] = useState<string | null>(null);

  const [creating, setCreating] = useState(false);

  /** Applies `update` to the list instantly, then saves; rolls back on error. */
  const run = async (action: () => Promise<unknown>, update: (list: ProjectDTO[]) => ProjectDTO[]) => {
    setError(null);
    try {
      await mutate(action().then(() => undefined), {
        optimisticData: (committed, displayed) => update(displayed ?? committed ?? []),
        populateCache: false,
        revalidate: true,
        rollbackOnError: true,
      });
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong");
      return false;
    }
  };

  const create = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const code = String(data.get("code") ?? "").trim();
    const name = String(data.get("name") ?? "").trim();
    setCreating(true);
    form.reset();
    const ok = await run(
      () => api.post(KEY, { code, name }),
      (list) => [...list, { id: tempId("project"), code, name, archived: false }],
    );
    setCreating(false);
    if (!ok) {
      (form.elements.namedItem("code") as HTMLInputElement).value = code;
      (form.elements.namedItem("name") as HTMLInputElement).value = name;
    }
  };

  const patchList = (id: string, patch: Partial<ProjectDTO>) => (list: ProjectDTO[]) =>
    list.map((p) => (p.id === id ? { ...p, ...patch } : p));

  return (
    <div className="flex min-h-full flex-col">
      <PageHeader title="Projects" description="Short codes that tag tasks and imported punchclock lines." />
      <PageBody width="narrow" className="space-y-6">
        <Card>
          <CardHeader
            title="New project"
            description="A short code (e.g. PL, HoT, IT4L). Imported lines starting with a code are linked automatically."
          />
          <CardContent>
            <form onSubmit={create} className="flex flex-wrap gap-2">
              <Input name="code" placeholder="Code" required maxLength={12} className="w-28 font-mono uppercase" />
              <Input name="name" placeholder="Name" required maxLength={80} className="min-w-48 flex-1" />
              <Button type="submit" loading={creating} tooltip="Create the project">
                <PlusIcon /> Add
              </Button>
            </form>
          </CardContent>
        </Card>

        {error && <ErrorNote>{error}</ErrorNote>}

        {!projects ? (
          <Loading />
        ) : projects.length === 0 ? (
          <EmptyState icon={<ProjectsIcon />} title="No projects yet" description="Add one above to start tagging tasks." />
        ) : (
          <Card>
            <CardHeader title="All projects" action={<Badge variant="primary">{projects.length}</Badge>} />
            <ul className="divide-y divide-border">
              {projects.map((project, i) => (
                <ProjectRow
                  key={project.id}
                  project={project}
                  dot={DOTS[i % DOTS.length]}
                  onSave={(patch) => run(() => api.patch(`${KEY}/${project.id}`, patch), patchList(project.id, patch))}
                  onDelete={() =>
                    window.confirm(`Delete ${project.code}? Tasks keep their history but lose the tag.`) &&
                    run(
                      () => api.delete(`${KEY}/${project.id}`),
                      (list) => list.filter((p) => p.id !== project.id),
                    )
                  }
                />
              ))}
            </ul>
          </Card>
        )}
      </PageBody>
    </div>
  );
}

type RowProps = {
  project: ProjectDTO;
  dot: string;
  onSave: (patch: Partial<Pick<ProjectDTO, "code" | "name" | "archived">>) => Promise<boolean>;
  onDelete: () => unknown;
};

function ProjectRow({ project, dot, onSave, onDelete }: RowProps) {
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState(project.code);
  const [name, setName] = useState(project.name);

  if (editing) {
    return (
      <li className="flex flex-wrap items-center gap-2 bg-accent/30 px-5 py-3">
        <Input value={code} onChange={(e) => setCode(e.target.value)} className="h-8 w-28 font-mono" aria-label="Code" autoFocus />
        <Input value={name} onChange={(e) => setName(e.target.value)} className="h-8 min-w-48 flex-1" aria-label="Name" />
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)} tooltip="Discard changes">Cancel</Button>
        <Button
          size="sm"
          onClick={() => {
            setEditing(false);
            return onSave({ code: code.trim(), name: name.trim() });
          }}
          tooltip="Save code and name"
        >
          Save
        </Button>
      </li>
    );
  }

  return (
    <li
      className={cn(
        "group flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/40",
        project.archived && "opacity-60",
        isOptimistic(project.id) && optimisticRowClass,
      )}
    >
      <span className={cn("size-2.5 shrink-0 rounded-full", dot)} aria-hidden />
      <span className="w-16 shrink-0 font-mono text-sm font-medium">{project.code}</span>
      <span className="min-w-0 flex-1 truncate text-sm">{project.name}</span>
      {project.archived && <Badge variant="outline">Archived</Badge>}
      <span className="flex gap-1">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => onSave({ archived: !project.archived })}
          tooltip={project.archived ? "Show it in project pickers again" : "Hide from project pickers; existing tags stay"}
        >
          {project.archived ? "Unarchive" : "Archive"}
        </Button>
        <IconButton label="Edit" tooltip="Rename or change the code" onClick={() => setEditing(true)}>
          <EditIcon />
        </IconButton>
        <IconButton label="Delete" tooltip="Delete the project; tasks lose this tag" onClick={onDelete} className="hover:bg-destructive/10 hover:text-destructive">
          <TrashIcon />
        </IconButton>
      </span>
    </li>
  );
}
