import { route } from "@/lib/http/route";
import { startTask } from "@/lib/services/tracking.service";
import { objectIdSchema } from "@/lib/validation/schemas";

export const POST = route<{ id: string }>(({ params }) => startTask(objectIdSchema.parse(params.id)));
