import "server-only";
import { cookies } from "next/headers";
import { env } from "@/lib/config/env";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession } from "./session";

/** Reads and verifies the session cookie for the current request. */
export async function getSession() {
  const store = await cookies();
  return verifySession(store.get(SESSION_COOKIE)?.value, env.sessionSecret);
}

export async function createSessionCookie(username: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(username, env.sessionSecret), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
