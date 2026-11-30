import { parseBody, route } from "@/lib/http/route";
import { deleteTask, updateTask } from "@/lib/services/task.service";
import { objectIdSchema, taskUpdateSchema } from "@/lib/validation/schemas";

type Params = { id: string };

export const PATCH = route<Params>(async ({ request, params }) =>
  updateTask(objectIdSchema.parse(params.id), await parseBody(request, taskUpdateSchema)),
);

export const DELETE = route<Params>(({ params }) => deleteTask(objectIdSchema.parse(params.id)));
