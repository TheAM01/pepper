import { createSessionCookie } from "@/lib/auth/server";
import { checkAdminCredentials } from "@/lib/auth/credentials";
import { unauthorized } from "@/lib/http/errors";
import { parseBody, route } from "@/lib/http/route";
import { loginSchema } from "@/lib/validation/schemas";

export const POST = route(
  async ({ request }) => {
    const { username, password } = await parseBody(request, loginSchema);
    if (!checkAdminCredentials(username, password)) throw unauthorized("Invalid username or password");
    await createSessionCookie(username);
  },
  { public: true, noDb: true },
);
