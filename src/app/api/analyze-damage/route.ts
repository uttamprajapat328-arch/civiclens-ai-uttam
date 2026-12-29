import { NextRequest, NextResponse } from "next/server";
import {
  analyzeRoadDamageWithGemma4,
  GemmaInvalidModelError,
  GemmaNotConfiguredError,
  GemmaRequestError,
} from "@/lib/ai/gemma4";
import { checkRateLimit, getClientIp } from "@/lib/auth/rateLimit";
import {
  MAX_COMPLAINT_PHOTOS,
  SUPPORTED_LANGUAGES,
  type Language,
} from "@/lib/types";
import { validateImageFiles } from "@/lib/validation";

export const runtime = "nodejs";

const WINDOW_15_MIN_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  // Basic IP-based rate limiting for public demo image analysis.
  const ip = getClientIp(request);
  const limit = checkRateLimit({
    key: `ai-analyze-ip:${ip}`,
    limit: 10,
    windowMs: WINDOW_15_MIN_MS,
  });
  if (!limit.allowed) {
    return NextResponse.json(
      {
        configured: true,
        error: "Too many AI analysis requests from this device. Please try again later.",
        retryAfterSeconds: limit.retryAfterSeconds,
      },
      { status: 429 }
    );
  }

  try {
    const formData = await request.formData();
    const rawFiles = formData
      .getAll("photos")
      .filter((item): item is File => item instanceof File);

    const fileError = validateImageFiles(rawFiles, MAX_COMPLAINT_PHOTOS);
    if (fileError) {
      return NextResponse.json({ error: fileError }, { status: 400 });
    }

    const rawLang = String(formData.get("language") || "en");
    const language: Language = SUPPORTED_LANGUAGES.includes(rawLang as Language)
      ? (rawLang as Language)
      : "en";

    const latRaw = formData.get("latitude");
    const lngRaw = formData.get("longitude");
    const latitude = latRaw ? Number(latRaw) : null;
    const longitude = lngRaw ? Number(lngRaw) : null;
    const addressHint = formData.get("addressHint")
      ? String(formData.get("addressHint")).trim().slice(0, 240)
      : null;

    const images = await Promise.all(
      rawFiles.map(async (file) => ({
        buffer: Buffer.from(await file.arrayBuffer()),
        mimeType: file.type,
      }))
    );

    const result = await analyzeRoadDamageWithGemma4({
      images,
      language,
      latitude: latitude != null && Number.isFinite(latitude) ? latitude : null,
      longitude: longitude != null && Number.isFinite(longitude) ? longitude : null,
      addressHint,
    });

    return NextResponse.json({
      configured: true,
      result,
    });
  } catch (error) {
    if (error instanceof GemmaNotConfiguredError) {
      return NextResponse.json(
        {
          configured: false,
          error: error.message,
        },
        { status: 503 }
      );
    }

    if (error instanceof GemmaInvalidModelError) {
      return NextResponse.json(
        {
          configured: false,
          error: error.message,
        },
        { status: 500 }
      );
    }

    if (error instanceof GemmaRequestError) {
      return NextResponse.json(
        {
          configured: true,
          error: error.message,
          retryable: error.retryable,
        },
        { status: error.status }
      );
    }

    const message =
      error instanceof Error ? error.message : "Failed to analyze images with Gemma 4.";
    return NextResponse.json({ configured: true, error: message }, { status: 502 });
  }
}
