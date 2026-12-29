import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { verifyAdminAccess } from "@/lib/adminAuth";
import {
  markWorkCompletedByAdmin,
  RepositoryError,
} from "@/lib/storage/repository";
import { markWorkCompletedSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { error: "Admin sign-in is required." },
      { status: 401 }
    );
  }
  if (user.role !== "admin") {
    return NextResponse.json(
      { error: "Forbidden: admin role is required to mark work completed." },
      { status: 403 }
    );
  }

  const keyGuard = verifyAdminAccess(request);
  if (!keyGuard.allowed) {
    return NextResponse.json({ error: keyGuard.reason }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    let note: string | undefined;
    const contentType = request.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const body = await request.json().catch(() => ({}));
      const validated = markWorkCompletedSchema.safeParse(body);
      if (!validated.success) {
        return NextResponse.json(
          { error: validated.error.issues[0]?.message || "Invalid note." },
          { status: 400 }
        );
      }
      note = validated.data.note;
    }

    const complaint = await markWorkCompletedByAdmin({
      complaintId: id,
      admin: user,
      note,
    });

    return NextResponse.json({ complaint });
  } catch (error) {
    if (error instanceof RepositoryError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Failed to mark work completed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
