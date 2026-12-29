export const SUPPORTED_LANGUAGES = ["en", "hi", "gu"] as const;
export type Language = (typeof SUPPORTED_LANGUAGES)[number];

export const MAX_COMPLAINT_PHOTOS = 3;
export const MAX_CITIZEN_VERIFICATION_PHOTOS = 3;
export const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_IMAGE_MIME_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;

export const COMPLAINT_STATUSES = [
  "Submitted",
  "Under Review",
  "Assigned",
  "In Progress",
  "awaiting_citizen_verification",
  "reopened",
  "resolved",
  "Rejected",
] as const;

export type ComplaintStatus = (typeof COMPLAINT_STATUSES)[number];

export const DAMAGE_CATEGORIES = [
  "pothole",
  "road_crack",
  "waterlogging",
  "cave_in",
  "broken_edge",
  "debris_obstruction",
  "other",
] as const;

export type DamageCategory = (typeof DAMAGE_CATEGORIES)[number];

export const SEVERITY_LEVELS = ["low", "medium", "high", "critical"] as const;
export type SeverityLevel = (typeof SEVERITY_LEVELS)[number];

export type PhotoKind =
  | "damage"
  | "repair_evidence" // historical read-only only; new admin uploads blocked
  | "citizen_verification"
  | "citizen_reopen";

export type UserRole = "citizen" | "admin";

export interface AuthUser {
  id: string;
  email: string;
  phone: string | null;
  phoneVerified: boolean;
  displayName: string;
  role: UserRole;
}

export interface ComplaintPhoto {
  id: string;
  complaintId: string;
  kind: PhotoKind;
  storagePath: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  caption?: string | null;
  uploadedBy: "citizen" | "admin";
  createdAt: string;
}

export interface StatusHistoryEntry {
  id: string;
  complaintId: string;
  fromStatus: ComplaintStatus | null;
  toStatus: ComplaintStatus;
  changedBy: string;
  actorId: string | null;
  actorRole: "citizen" | "admin" | "system" | null;
  action: string | null;
  note: string | null;
  photoIds: string[];
  evidencePhotoCount: number;
  createdAt: string;
}

export interface NotificationRecord {
  id: string;
  recipientUserId: string | null;
  recipientRole: UserRole;
  complaintId: string;
  eventType:
    | "work_marked_completed"
    | "complaint_reopened"
    | "complaint_resolved";
  title: string;
  message: string;
  readAt: string | null;
  createdAt: string;
}

export interface ComplaintRecord {
  id: string;
  trackingCode: string;
  title: string;
  description: string;
  category: DamageCategory;
  severity: SeverityLevel;
  language: Language;
  latitude: number | null;
  longitude: number | null;
  gpsAccuracyMeters: number | null;
  locationCapturedAt: string | null;
  addressHint: string | null;
  status: ComplaintStatus;
  aiGenerated: boolean;
  aiModel: string | null;
  citizenReviewed: boolean;
  assignedTo: string | null;
  citizenName: string | null;
  citizenPhone: string | null; // Returned ONLY to authenticated admins; redacted publicly
  createdByUserId: string | null;
  completionClaimedBy: string | null;
  completionClaimedAt: string | null;
  resolvedVerifiedBy: string | null;
  resolvedVerifiedAt: string | null;
  reopenedBy: string | null;
  reopenedAt: string | null;
  reopenCount: number;
  createdAt: string;
  updatedAt: string;
  damagePhotos: ComplaintPhoto[];
  repairEvidencePhotos: ComplaintPhoto[]; // historical only
  citizenVerificationPhotos: ComplaintPhoto[];
  citizenReopenPhotos: ComplaintPhoto[];
  statusHistory: StatusHistoryEntry[];
}

export interface DamageAnalysisResult {
  title: string;
  description: string;
  category: DamageCategory;
  severity: SeverityLevel;
  observations: string[];
  model: string;
}

export interface BackendHealthStatus {
  gemma4: {
    configured: boolean;
    model: string;
  };
  supabase: {
    configured: boolean;
    mode: "supabase" | "local-preview";
  };
  adminGuard: {
    enabled: boolean;
  };
}
