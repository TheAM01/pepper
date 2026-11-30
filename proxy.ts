import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, verifySession } from "@/lib/auth/session";

const PUBLIC_API = new Set(["/api/auth/login"]);

/**
 * Optimistic auth gate. Route handlers re-verify the session (see
 * `lib/http/route.ts`), so this only handles redirects and early rejects.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await verifySession(
    request.cookies.get(SESSION_COOKIE)?.value,
    process.env.SESSION_SECRET,
  );

  if (pathname === "/login") {
    return session ? NextResponse.redirect(new URL("/app", request.url)) : NextResponse.next();
  }

  if (session || PUBLIC_API.has(pathname)) return NextResponse.next();

  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("next", pathname);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  matcher: ["/", "/login", "/app/:path*", "/api/:path*"],
};
