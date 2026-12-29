import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { verifyAdminAccess } from "@/lib/adminAuth";
import {
  RepositoryError,
  updateComplaintStatusByAdmin,
} from "@/lib/storage/repository";
import { adminStatusUpdateSchema } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(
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
      { error: "Forbidden: admin role is required." },
      { status: 403 }
    );
  }

  const keyGuard = verifyAdminAccess(request);
  if (!keyGuard.allowed) {
    return NextResponse.json({ error: keyGuard.reason }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const validated = adminStatusUpdateSchema.safeParse(body);

    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            validated.error.issues[0]?.message ||
            "Invalid status update payload.",
        },
        { status: 400 }
      );
    }

    const complaint = await updateComplaintStatusByAdmin({
      complaintId: id,
      toStatus: validated.data.toStatus,
      admin: user,
      note: validated.data.note,
      assignedTo: validated.data.assignedTo,
    });

    return NextResponse.json({ complaint });
  } catch (error) {
    if (error instanceof RepositoryError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error
        ? error.message
        : "Failed to update complaint status.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
