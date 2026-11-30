import { parseBody, route } from "@/lib/http/route";
import { deleteProject, updateProject } from "@/lib/services/project.service";
import { objectIdSchema, projectUpdateSchema } from "@/lib/validation/schemas";

type Params = { id: string };

export const PATCH = route<Params>(async ({ request, params }) =>
  updateProject(objectIdSchema.parse(params.id), await parseBody(request, projectUpdateSchema)),
);

export const DELETE = route<Params>(({ params }) => deleteProject(objectIdSchema.parse(params.id)));
