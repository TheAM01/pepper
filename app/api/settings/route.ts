import { cookies } from "next/headers";
import { parseBody, route } from "@/lib/http/route";
import { getSettings, updateSettings } from "@/lib/services/settings.service";
import { THEME_COOKIE } from "@/lib/theme";
import { settingsUpdateSchema } from "@/lib/validation/schemas";

export const GET = route(() => getSettings());

export const PATCH = route(async ({ request }) => {
  const settings = await updateSettings(await parseBody(request, settingsUpdateSchema));
  (await cookies()).set(THEME_COOKIE, settings.theme, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
  return settings;
});
