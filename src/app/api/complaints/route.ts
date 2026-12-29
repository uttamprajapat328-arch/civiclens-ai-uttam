import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import { getAuthenticatedUser } from "@/lib/auth/session";
import {
  createComplaint,
  getStorageMode,
  listComplaints,
  RepositoryError,
  sanitizeComplaintForViewer,
} from "@/lib/storage/repository";
import { MAX_COMPLAINT_PHOTOS } from "@/lib/types";
import { createComplaintSchema, validateImageFiles } from "@/lib/validation";

export const runtime = "nodejs";

const WINDOW_15_MIN_MS = 15 * 60 * 1000;

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const status = searchParams.get("status") || "all";
    const query = searchParams.get("q") || "";
    const mine = searchParams.get("mine") === "1";

    const viewer = await getAuthenticatedUser(request);
    const isAdmin = viewer?.role === "admin";

    let createdByUserId: string | undefined;
    if (mine) {
      if (!viewer) {
        return NextResponse.json(
          { error: "Authentication required." },
          { status: 401 }
        );
      }
      createdByUserId = viewer.id;
    }

    const complaints = await listComplaints({
      status,
      query,
      createdByUserId,
    });
    return NextResponse.json({
      storageMode: getStorageMode(),
      complaints: complaints.map((c) => sanitizeComplaintForViewer(c, isAdmin)),
    });
  } catch (error) {
    if (error instanceof RepositoryError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    return NextResponse.json(
      { error: "Failed to load complaints." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  // Basic IP-based spam protection for public hackathon demo submission.
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `complaint-submit-ip:${ip}`,
    limit: 5,
    windowMs: WINDOW_15_MIN_MS,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        error: "Too many complaints submitted from this device. Please try again later.",
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const rawPayload = formData.get("payload");
    if (typeof rawPayload !== "string") {
      return NextResponse.json(
        { error: "Missing complaint payload." },
        { status: 400 }
      );
    }

    let parsedPayload: unknown;
    try {
      parsedPayload = JSON.parse(rawPayload);
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON payload." },
        { status: 400 }
      );
    }

    // Strict server-side validation: citizenName + Indian 10-digit citizenPhone required.
    const validated = createComplaintSchema.safeParse(parsedPayload);
    if (!validated.success) {
      return NextResponse.json(
        {
          error:
            validated.error.issues[0]?.message || "Invalid complaint fields.",
          issues: validated.error.issues.map((i) => ({
            path: i.path,
            message: i.message,
          })),
        },
        { status: 400 }
      );
    }

    const files = formData
      .getAll("photos")
      .filter((item): item is File => item instanceof File);

    const fileError = validateImageFiles(files, MAX_COMPLAINT_PHOTOS);
    if (fileError) {
      return NextResponse.json({ error: fileError }, { status: 400 });
    }

    const photos = await Promise.all(
      files.map(async (file) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type,
        sizeBytes: file.size,
        originalName: file.name,
      }))
    );

    // Optional: if an authenticated citizen session happens to exist, retain ownership;
    // otherwise store created_by_user_id = null (never fake ownership).
    const maybeUser = await getAuthenticatedUser(request);
    const owner = maybeUser?.role === "citizen" ? maybeUser : null;

    // Never log citizenPhone or sensitive contact details.
    const complaint = await createComplaint({
      ...validated.data,
      createdBy: owner,
      photos,
    });

    return NextResponse.json(
      {
        storageMode: getStorageMode(),
        complaint: sanitizeComplaintForViewer(complaint, false),
      },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof RepositoryError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    const message =
      error instanceof Error ? error.message : "Failed to submit complaint.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
