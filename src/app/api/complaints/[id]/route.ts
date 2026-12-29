import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import {
  getComplaintById,
  getStorageMode,
  RepositoryError,
  sanitizeComplaintForViewer,
} from "@/lib/storage/repository";

export const runtime = "nodejs";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const complaint = await getComplaintById(id);
    if (!complaint) {
      return NextResponse.json({ error: "Complaint not found." }, { status: 404 });
    }
    const viewer = await getAuthenticatedUser(request);
    const isAdmin = viewer?.role === "admin";
    return NextResponse.json({
      storageMode: getStorageMode(),
      complaint: sanitizeComplaintForViewer(complaint, isAdmin),
    });
  } catch (error) {
    if (error instanceof RepositoryError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Failed to load complaint." },
      { status: 500 }
    );
  }
}
