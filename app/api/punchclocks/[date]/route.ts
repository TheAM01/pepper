import { route } from "@/lib/http/route";
import { getPunchclock } from "@/lib/services/punchclock.service";
import { dateKeySchema } from "@/lib/validation/schemas";

export const GET = route<{ date: string }>(({ params }) => getPunchclock(dateKeySchema.parse(params.date)));
