import { parseBody, route } from "@/lib/http/route";
import { createTask } from "@/lib/services/task.service";
import { taskCreateSchema } from "@/lib/validation/schemas";

export const POST = route(async ({ request }) => createTask(await parseBody(request, taskCreateSchema)));
