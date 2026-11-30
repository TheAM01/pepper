import { route } from "@/lib/http/route";
import { exportPunchclock } from "@/lib/services/punchclock.service";
import { dateKeySchema } from "@/lib/validation/schemas";

/** Downloads the day's punchclock as "dd-mm-yyyy.txt" in the new format. */
export const GET = route<{ date: string }>(async ({ params }) => {
  const { filename, text } = await exportPunchclock(dateKeySchema.parse(params.date));
  return new Response(text, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
});
