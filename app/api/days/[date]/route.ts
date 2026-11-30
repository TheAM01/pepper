import { parseBody, route } from "@/lib/http/route";
import { deleteDay } from "@/lib/services/day.service";
import { updateDayBounds } from "@/lib/services/timeline.service";
import { dateKeySchema, dayUpdateSchema } from "@/lib/validation/schemas";

type Params = { date: string };

/** Corrects when the day started (and ended, if it's closed). */
export const PATCH = route<Params>(async ({ request, params }) =>
  updateDayBounds(dateKeySchema.parse(params.date), await parseBody(request, dayUpdateSchema)),
);

export const DELETE = route<Params>(({ params }) => deleteDay(dateKeySchema.parse(params.date)));
