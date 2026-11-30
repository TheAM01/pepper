import { route } from "@/lib/http/route";
import { getDashboard } from "@/lib/services/dashboard.service";

export const GET = route(() => getDashboard());
