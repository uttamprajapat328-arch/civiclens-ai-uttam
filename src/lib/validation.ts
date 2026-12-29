import { z } from "zod";
import {
  ALLOWED_IMAGE_MIME_TYPES,
  COMPLAINT_STATUSES,
  DAMAGE_CATEGORIES,
  MAX_COMPLAINT_PHOTOS,
  MAX_PHOTO_SIZE_BYTES,
  SEVERITY_LEVELS,
  SUPPORTED_LANGUAGES,
} from "./types";

/**
 * Normalizes an Indian 10-digit mobile number with optional +91 / 91 prefix,
 * spaces, or hyphens into canonical E.164 format (`+91XXXXXXXXXX`).
 * Returns null if invalid.
 */
export function normalizeIndianMobile(raw: string): string | null {
  const cleaned = raw.trim().replace(/[\s()-]/g, "");
  let digits = cleaned;
  if (digits.startsWith("+91")) {
    digits = digits.slice(3);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    digits = digits.slice(2);
  }
  if (!/^[6-9]\d{9}$/.test(digits)) {
    return null;
  }
  return `+91${digits}`;
}

export const indianMobileSchema = z
  .string()
  .trim()
  .min(1, "Mobile number is required.")
  .transform((val, ctx) => {
    const normalized = normalizeIndianMobile(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          "Enter a valid 10-digit Indian mobile number (optional +91 prefix).",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const createComplaintSchema = z.object({
  citizenName: z
    .string()
    .trim()
    .min(2, "Full name is required (minimum 2 characters).")
    .max(80, "Full name must be 80 characters or fewer."),
  citizenPhone: indianMobileSchema,
  title: z.string().trim().min(5, "Title must be at least 5 characters").max(120),
  description: z
    .string()
    .trim()
    .min(15, "Description must be at least 15 characters")
    .max(2000),
  category: z.enum(DAMAGE_CATEGORIES),
  severity: z.enum(SEVERITY_LEVELS),
  language: z.enum(SUPPORTED_LANGUAGES).default("en"),
  latitude: z.number().finite().min(-90).max(90).nullable(),
  longitude: z.number().finite().min(-180).max(180).nullable(),
  gpsAccuracyMeters: z.number().finite().nonnegative().nullable().optional(),
  locationCapturedAt: z.string().datetime().nullable().optional(),
  addressHint: z.string().trim().max(240).nullable().optional(),
  aiGenerated: z.boolean().default(false),
  aiModel: z.string().trim().max(80).nullable().optional(),
  citizenReviewed: z.literal(true, {
    errorMap: () => ({
      message: "You must review and confirm the complaint before submitting.",
    }),
  }),
});

export const adminStatusUpdateSchema = z.object({
  toStatus: z.enum(COMPLAINT_STATUSES),
  note: z
    .string()
    .trim()
    .min(3, "Please add a short audit note for this status change.")
    .max(500),
  assignedTo: z.string().trim().max(100).optional(),
});

export const markWorkCompletedSchema = z.object({
  note: z
    .string()
    .trim()
    .min(3, "Please add a brief note describing the completed work.")
    .max(500)
    .optional(),
});

export const citizenVerifySchema = z.object({
  decision: z.enum(["resolved", "reopened"]),
  note: z.string().trim().max(500).optional(),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email("Please enter a valid admin email address."),
  password: z.string().min(1, "Password is required.").max(128),
});

export function validateImageFiles(
  files: File[],
  maxFiles: number = MAX_COMPLAINT_PHOTOS,
  allowEmpty = false
): string | null {
  if (files.length === 0) {
    return allowEmpty ? null : "Please attach at least 1 image.";
  }
  if (files.length > maxFiles) {
    return `You can attach a maximum of ${maxFiles} images.`;
  }
  for (const file of files) {
    if (
      !ALLOWED_IMAGE_MIME_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_MIME_TYPES)[number]
      )
    ) {
      return `Unsupported image format (${file.type || "unknown"}). Use JPG, PNG, or WebP.`;
    }
    if (file.size === 0 || file.size > MAX_PHOTO_SIZE_BYTES) {
      return `"${file.name}" exceeds the 5 MB limit or is empty.`;
    }
  }
  return null;
}

export function generateTrackingCode(): string {
  const year = new Date().getFullYear();
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let suffix = "";
  for (let i = 0; i < 6; i += 1) {
    suffix += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `CL-${year}-${suffix}`;
}
