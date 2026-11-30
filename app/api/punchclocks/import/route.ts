import { parseBody, route } from "@/lib/http/route";
import { importPunchclock } from "@/lib/services/punchclock.service";
import { punchclockImportSchema } from "@/lib/validation/schemas";

export const POST = route(async ({ request }) => {
  const { date, text } = await parseBody(request, punchclockImportSchema);
  return importPunchclock(date, text);
});
