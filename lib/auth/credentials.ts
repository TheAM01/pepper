import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { env } from "@/lib/config/env";

/** Constant-time string comparison (hashing first equalises lengths). */
function safeEqual(a: string, b: string): boolean {
  const hashA = createHash("sha256").update(a).digest();
  const hashB = createHash("sha256").update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function checkAdminCredentials(username: string, password: string): boolean {
  // Evaluate both to avoid leaking which field was wrong via timing.
  const userOk = safeEqual(username, env.adminUsername);
  const passOk = safeEqual(password, env.adminPassword);
  return userOk && passOk;
}
