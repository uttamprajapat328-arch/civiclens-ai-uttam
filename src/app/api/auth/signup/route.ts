import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Public email/password registration is disabled.
 * - Citizens register/login using Phone OTP (/api/auth/citizen/send-otp).
 * - Admin accounts must be provisioned by an authorized administrator.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Public account registration is disabled. Citizens can submit complaints directly without login, and admin accounts must be provisioned by an authorized administrator.",
    },
    { status: 403 }
  );
}
