import { route } from "@/lib/http/route";
import { listDaySummaries } from "@/lib/services/day.service";

export const GET = route(() => listDaySummaries());
