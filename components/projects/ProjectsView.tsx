"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import { Button } from "@/components/ui/Button";
import { Card, SectionHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/fields";
import { api, fetcher } from "@/lib/client/api";
import { cn } from "@/lib/client/cn";
import type { ProjectDTO } from "@/types/api";

const KEY = "/api/projects";

export function ProjectsView() {
  const { data: projects, mutate } = useSWR<ProjectDTO[]>(KEY, fetcher);
  const [error, setError] = useState<string | null>(null);

  const run = async (action: () => Promise<unknown>) => {
    setError(null);
    try {
      await action();
      await mutate();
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
    const ok = await run(() => api.post(KEY, { code: data.get("code"), name: data.get("name") }));
    if (ok) form.reset();
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
        <p className="mt-1 text-sm text-muted">
          A short code (e.g. PL, HoT, IT4L) tags tasks. Imported lines starting with a code are linked automatically.
        </p>
      </div>

      <Card className="p-4">
        <SectionHeader title="New project" />
        <form onSubmit={create} className="flex flex-wrap gap-2">
          <Input name="code" placeholder="Code" required maxLength={12} className="w-28 font-mono uppercase" />
          <Input name="name" placeholder="Name" required maxLength={80} className="min-w-48 flex-1" />
          <Button type="submit" variant="solid">Add</Button>
        </form>
      </Card>

      {error && <p role="alert" className="border-l-2 border-fg pl-3 text-sm">{error}</p>}

      <ul className="flex flex-col border-t border-line">
        {projects?.map((project) => (
          <ProjectRow
            key={project.id}
            project={project}
            onSave={(patch) => run(() => api.patch(`${KEY}/${project.id}`, patch))}
            onDelete={() =>
              window.confirm(`Delete ${project.code}? Tasks keep their history but lose the tag.`) &&
              run(() => api.delete(`${KEY}/${project.id}`))
            }
          />
        ))}
        {projects?.length === 0 && <li className="py-4 text-sm text-muted">No projects yet.</li>}
      </ul>
    </div>
  );
}

type RowProps = {
  project: ProjectDTO;
  onSave: (patch: Partial<Pick<ProjectDTO, "code" | "name" | "archived">>) => Promise<boolean>;
  onDelete: () => void;
};

function ProjectRow({ project, onSave, onDelete }: RowProps) {
  const [editing, setEditing] = useState(false);
  const [code, setCode] = useState(project.code);
  const [name, setName] = useState(project.name);

  if (editing) {
    return (
      <li className="flex flex-wrap items-center gap-2 border-b border-line py-2.5">
        <Input value={code} onChange={(e) => setCode(e.target.value)} className="w-28 font-mono" aria-label="Code" />
        <Input value={name} onChange={(e) => setName(e.target.value)} className="min-w-48 flex-1" aria-label="Name" />
        <Button size="sm" variant="solid" onClick={async () => (await onSave({ code, name })) && setEditing(false)}>
          Save
        </Button>
        <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
      </li>
    );
  }

  return (
    <li className={cn("flex items-center gap-4 border-b border-line py-2.5", project.archived && "text-muted")}>
      <span className="w-20 font-mono text-sm">{project.code}</span>
      <span className="flex-1 text-sm">
        {project.name}
        {project.archived && <span className="eyebrow ml-2">archived</span>}
      </span>
      <Button size="sm" variant="ghost" onClick={() => setEditing(true)}>Edit</Button>
      <Button size="sm" variant="ghost" onClick={() => onSave({ archived: !project.archived })}>
        {project.archived ? "Unarchive" : "Archive"}
      </Button>
      <Button size="sm" variant="ghost" onClick={onDelete}>Delete</Button>
    </li>
  );
}
