import type { Theme } from "@/types/api";

/**
 * The theme preference lives in Settings and is mirrored into a (non-httpOnly)
 * cookie so an inline script can apply it before first paint.
 */
export const THEME_COOKIE = "pepper_theme";

/** Runs in <head>: sets html[data-theme] from the cookie for forced light/dark. */
export const themeBootScript = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=(light|dark)(?:;|$)/);if(m)document.documentElement.setAttribute("data-theme",m[1])}catch(e){}})()`;

/** Applies a theme immediately on the client (after saving settings). */
export function applyTheme(theme: Theme) {
  if (theme === "system") document.documentElement.removeAttribute("data-theme");
  else document.documentElement.setAttribute("data-theme", theme);
}
