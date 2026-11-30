import { route } from "@/lib/http/route";
import { startBreak } from "@/lib/services/tracking.service";

export const POST = route(() => startBreak());
