import { route } from "@/lib/http/route";
import { startDay } from "@/lib/services/day.service";

export const POST = route(() => startDay());
