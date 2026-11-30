import "server-only";
import { unstable_rethrow } from "next/navigation";
import { NextResponse } from "next/server";
import { ZodError, type ZodType } from "zod";
import { getSession } from "@/lib/auth/server";
import { connectDB } from "@/lib/db/mongoose";
import { HttpError, badRequest, unauthorized } from "./errors";

type Params = Record<string, string | string[]>;

type HandlerContext<P extends Params> = {
  request: Request;
  params: P;
};

type Handler<P extends Params> = (ctx: HandlerContext<P>) => Promise<unknown>;

type RouteOptions = {
  /** Skip the session check (login endpoint only). */
  public?: boolean;
  /** Skip connecting to MongoDB. */
  noDb?: boolean;
};

/**
 * Wraps a route handler with: session verification, DB connection,
 * JSON serialisation and uniform error responses.
 *
 * Returning a `Response` from the handler bypasses JSON serialisation
 * (used for file downloads).
 */
export function route<P extends Params = Params>(handler: Handler<P>, options: RouteOptions = {}) {
  return async (request: Request, context: { params: Promise<P> }) => {
    try {
      if (!options.public && !(await getSession())) throw unauthorized();
      if (!options.noDb) await connectDB();

      const result = await handler({ request, params: await context.params });
      if (result instanceof Response) return result;
      return NextResponse.json(result ?? { ok: true });
    } catch (error) {
      unstable_rethrow(error); // let Next.js internals (prerender bailouts etc.) propagate
      return toErrorResponse(error);
    }
  };
}

function toErrorResponse(error: unknown) {
  if (error instanceof HttpError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    const message = error.issues.map((i) => `${i.path.join(".") || "body"}: ${i.message}`).join("; ");
    return NextResponse.json({ error: message }, { status: 400 });
  }
  console.error("[api] unhandled error", error);
  return NextResponse.json({ error: "Internal server error" }, { status: 500 });
}

/** Parses and validates a JSON request body against a zod schema. */
export async function parseBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  let json: unknown;
  try {
    json = await request.json();
  } catch {
    throw badRequest("Request body must be valid JSON");
  }
  return schema.parse(json);
}
