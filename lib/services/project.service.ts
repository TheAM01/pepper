import "server-only";
import { Project, Task } from "@/lib/models";
import { conflict, notFound } from "@/lib/http/errors";
import type { ProjectCreate, ProjectUpdate } from "@/lib/validation/schemas";
import type { ProjectDTO } from "@/types/api";
import { toProjectDTO } from "./mappers";

function isDuplicateKey(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: number }).code === 11000;
}

export async function listProjects(): Promise<ProjectDTO[]> {
  const docs = await Project.find().sort({ archived: 1, code: 1 }).lean();
  return docs.map(toProjectDTO);
}

export async function createProject(input: ProjectCreate): Promise<ProjectDTO> {
  try {
    const doc = await Project.create(input);
    return toProjectDTO(doc.toObject());
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict(`Project code “${input.code}” already exists`);
    throw error;
  }
}

export async function updateProject(id: string, patch: ProjectUpdate): Promise<ProjectDTO> {
  try {
    const doc = await Project.findByIdAndUpdate(id, { $set: patch }, { returnDocument: "after", lean: true });
    if (!doc) throw notFound("Project");
    return toProjectDTO(doc);
  } catch (error) {
    if (isDuplicateKey(error)) throw conflict(`Project code “${patch.code}” already exists`);
    throw error;
  }
}

/** Deletes a project and detaches it from its tasks. */
export async function deleteProject(id: string): Promise<void> {
  const doc = await Project.findByIdAndDelete(id);
  if (!doc) throw notFound("Project");
  await Task.updateMany({ projectId: doc._id }, { $set: { projectId: null } });
}

/** Finds a project whose code matches the first word of `title` (case-insensitive). */
export async function matchProjectByTitle(title: string): Promise<string | null> {
  const firstWord = title.trim().split(/\s+/)[0];
  if (!firstWord) return null;
  const escaped = firstWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const doc = await Project.findOne({ code: new RegExp(`^${escaped}$`, "i") }).lean();
  return doc ? doc._id.toString() : null;
}
