import { parseBody, route } from "@/lib/http/route";
import { createPunchEntry } from "@/lib/services/timeline.service";
import { punchEntryCreateSchema } from "@/lib/validation/schemas";

/** Adds a missed session or break to a day. */
export const POST = route(async ({ request }) => createPunchEntry(await parseBody(request, punchEntryCreateSchema)));
