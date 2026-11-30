import { parseBody, route } from "@/lib/http/route";
import { createProject, listProjects } from "@/lib/services/project.service";
import { projectCreateSchema } from "@/lib/validation/schemas";

export const GET = route(() => listProjects());

export const POST = route(async ({ request }) => createProject(await parseBody(request, projectCreateSchema)));
