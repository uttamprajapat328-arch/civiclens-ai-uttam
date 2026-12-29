import { NextRequest, NextResponse } from "next/server";
import {
  getAuthenticatedUser,
  hasVerifiedCitizenPhone,
} from "@/lib/auth/session";
import {
  RepositoryError,
  verifyComplaintByCitizen,
} from "@/lib/storage/repository";
import { MAX_CITIZEN_VERIFICATION_PHOTOS } from "@/lib/types";
import { citizenVerifySchema, validateImageFiles } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in with your verified mobile number (OTP) to verify this complaint." },
      { status: 401 }
    );
  }
  if (!hasVerifiedCitizenPhone(user)) {
    return NextResponse.json(
      {
        error:
          "A verified mobile number (Phone OTP) is required to verify or reopen complaint resolution.",
      },
      { status: 403 }
    );
  }

  try {
    const { id } = await context.params;
    const contentType = request.headers.get("content-type") || "";
    let rawDecision = "";
    let rawNote = "";
    let files: File[] = [];

    if (contentType.includes("multipart/form-data")) {
      const formData = await request.formData();
      rawDecision = String(formData.get("decision") || "");
      rawNote = formData.get("note") ? String(formData.get("note")) : "";
      files = formData
        .getAll("photos")
        .filter((item): item is File => item instanceof File && item.size > 0);
    } else {
      const body = await request.json().catch(() => ({}));
      rawDecision = String(body.decision || "");
      rawNote = typeof body.note === "string" ? body.note : "";
    }

    const validated = citizenVerifySchema.safeParse({
      decision: rawDecision,
      note: rawNote || undefined,
    });
    if (!validated.success) {
      return NextResponse.json(
        { error: validated.error.issues[0]?.message || "Invalid verification payload." },
        { status: 400 }
      );
    }

    const fileError = validateImageFiles(
      files,
      MAX_CITIZEN_VERIFICATION_PHOTOS,
      true // photos are OPTIONAL for both Yes (resolved) and No (reopened)
    );
    if (fileError) {
      return NextResponse.json({ error: fileError }, { status: 400 });
    }

    const photos = await Promise.all(
      files.map(async (file) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type,
        sizeBytes: file.size,
        originalName: file.name,
        caption: validated.data.note || null,
      }))
    );

    const complaint = await verifyComplaintByCitizen({
      complaintId: id,
      citizen: user,
      decision: validated.data.decision,
      note: validated.data.note,
      photos,
    });

    return NextResponse.json({ complaint });
  } catch (error) {
    if (error instanceof RepositoryError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Failed to verify complaint.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
