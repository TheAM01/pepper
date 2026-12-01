import { parseBody, route } from "@/lib/http/route";
import { deleteDay } from "@/lib/services/day.service";
import { getDayView } from "@/lib/services/punchclock.service";
import { updateDayBounds } from "@/lib/services/timeline.service";
import { dateKeySchema, dayUpdateSchema } from "@/lib/validation/schemas";

type Params = { date: string };

/** The day as it was: punchclock, totals and tasks. */
export const GET = route<Params>(({ params }) => getDayView(dateKeySchema.parse(params.date)));

/** Corrects when the day started (and ended, if it's closed). */
export const PATCH = route<Params>(async ({ request, params }) =>
  updateDayBounds(dateKeySchema.parse(params.date), await parseBody(request, dayUpdateSchema)),
);

export const DELETE = route<Params>(({ params }) => deleteDay(dateKeySchema.parse(params.date)));
