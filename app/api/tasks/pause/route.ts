import { route } from "@/lib/http/route";
import { pauseTask } from "@/lib/services/tracking.service";

/** Pauses whichever task is currently running. */
export const POST = route(() => pauseTask());
