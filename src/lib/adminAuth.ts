import crypto from "crypto";
import type { NextRequest } from "next/server";

export function isAdminGuardEnabled(): boolean {
  return Boolean(process.env.ADMIN_ACCESS_KEY?.trim());
}

/**
 * Checks optional ADMIN_ACCESS_KEY for hackathon MVP protection on admin mutation routes.
 * For production, replace this with Supabase Auth JWT + RBAC claims.
 */
export function verifyAdminAccess(request: NextRequest): {
  allowed: boolean;
  reason?: string;
} {
  const expected = process.env.ADMIN_ACCESS_KEY?.trim();
  if (!expected) {
    return { allowed: true };
  }

  const provided = request.headers.get("x-admin-key")?.trim() || "";
  if (!provided) {
    return {
      allowed: false,
      reason: "Admin access key is required. Enter ADMIN_ACCESS_KEY in the dashboard.",
    };
  }

  const expectedBuf = Buffer.from(expected, "utf8");
  const providedBuf = Buffer.from(provided, "utf8");
  if (
    expectedBuf.length !== providedBuf.length ||
    !crypto.timingSafeEqual(expectedBuf, providedBuf)
  ) {
    return {
      allowed: false,
      reason: "Invalid admin access key.",
    };
  }

  return { allowed: true };
}
