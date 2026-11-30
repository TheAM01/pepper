import { route } from "@/lib/http/route";
import { endDay } from "@/lib/services/day.service";

export const POST = route(() => endDay());
