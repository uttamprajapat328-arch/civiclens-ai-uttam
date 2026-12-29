import { NextResponse } from "next/server";

export const runtime = "nodejs";

/**
 * Admin repair/resolution evidence photo uploads are permanently disabled
 * under the Citizen-Verified Resolution System.
 */
export async function POST() {
  return NextResponse.json(
    {
      error:
        "Admin repair/resolution evidence photo uploads are disabled. Use 'Mark Work Completed' to request verification from the original citizen.",
    },
    { status: 403 }
  );
}
