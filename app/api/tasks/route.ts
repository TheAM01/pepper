import { parseBody, route } from "@/lib/http/route";
import { createTask, listPickableTasks } from "@/lib/services/task.service";
import { taskCreateSchema } from "@/lib/validation/schemas";

/** Open + recently completed tasks, for "add a session" pickers. */
export const GET = route(() => listPickableTasks());

export const POST = route(async ({ request }) => createTask(await parseBody(request, taskCreateSchema)));
