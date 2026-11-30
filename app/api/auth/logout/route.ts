import { clearSessionCookie } from "@/lib/auth/server";
import { route } from "@/lib/http/route";

export const POST = route(
  async () => {
    await clearSessionCookie();
  },
  { noDb: true },
);
