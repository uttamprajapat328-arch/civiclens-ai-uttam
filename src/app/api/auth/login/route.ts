import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Replaced by separate role-specific endpoints:
 * - Citizens (Phone OTP): POST /api/auth/citizen/send-otp & /verify-otp
 * - Admins (Email + Password): POST /api/auth/admin/login
 */
export async function POST() {
  return NextResponse.json(
    {
      error: "Use POST /api/auth/admin/login for administrator sign-in.",
    },
    { status: 410 }
  );
}
