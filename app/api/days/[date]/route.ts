import { route } from "@/lib/http/route";
import { deleteDay } from "@/lib/services/day.service";
import { dateKeySchema } from "@/lib/validation/schemas";

export const DELETE = route<{ date: string }>(({ params }) => deleteDay(dateKeySchema.parse(params.date)));
