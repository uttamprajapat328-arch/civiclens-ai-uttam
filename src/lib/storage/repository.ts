import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import {
  getSupabaseServerClient,
  getSupabaseStorageBucket,
  isSupabaseServerConfigured,
} from "@/lib/supabase/server";
import {
  canAdminMarkWorkCompleted,
  canAdminTransitionStatus,
  canCitizenVerify,
} from "@/lib/status";
import { generateTrackingCode } from "@/lib/validation";
import type {
  AuthUser,
  ComplaintPhoto,
  ComplaintRecord,
  ComplaintStatus,
  DamageCategory,
  Language,
  NotificationRecord,
  PhotoKind,
  SeverityLevel,
  StatusHistoryEntry,
} from "@/lib/types";

const LOCAL_DATA_DIR = path.join(process.cwd(), ".local-data");
const LOCAL_UPLOADS_DIR = path.join(LOCAL_DATA_DIR, "uploads");
const LOCAL_DB_FILE = path.join(LOCAL_DATA_DIR, "complaints.json");
const LOCAL_NOTIF_FILE = path.join(LOCAL_DATA_DIR, "notifications.json");
const SIGNED_URL_TTL_SECONDS = 3600; // 1 hour short-lived signed URLs for private bucket
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class RepositoryError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "RepositoryError";
    this.status = status;
  }
}

export interface IncomingPhoto {
  buffer: Buffer;
  mimeType: string;
  sizeBytes: number;
  originalName: string;
  caption?: string | null;
}

export interface CreateComplaintInput {
  citizenName: string;
  citizenPhone: string;
  title: string;
  description: string;
  category: DamageCategory;
  severity: SeverityLevel;
  language: Language;
  latitude: number | null;
  longitude: number | null;
  gpsAccuracyMeters?: number | null;
  locationCapturedAt?: string | null;
  addressHint?: string | null;
  aiGenerated: boolean;
  aiModel?: string | null;
  citizenReviewed: boolean;
  createdBy?: AuthUser | null;
  photos: IncomingPhoto[];
}

/**
 * Strips admin-only citizen contact details (mobile number) for public/non-admin responses.
 */
export function sanitizeComplaintForViewer(
  record: ComplaintRecord,
  isAdmin: boolean
): ComplaintRecord {
  if (isAdmin) {
    return record;
  }
  return {
    ...record,
    citizenPhone: null,
  };
}

export interface AdminStatusUpdateInput {
  complaintId: string;
  toStatus: ComplaintStatus;
  admin: AuthUser;
  note: string;
  assignedTo?: string;
}

export interface MarkWorkCompletedInput {
  complaintId: string;
  admin: AuthUser;
  note?: string;
}

export interface CitizenVerifyInput {
  complaintId: string;
  citizen: AuthUser;
  decision: "resolved" | "reopened";
  note?: string;
  photos?: IncomingPhoto[];
}

export function getStorageMode(): "supabase" | "local-preview" {
  return isSupabaseServerConfigured() ? "supabase" : "local-preview";
}

function extensionFromMime(mimeType: string): string {
  switch (mimeType) {
    case "image/png":
      return "png";
    case "image/webp":
      return "webp";
    default:
      return "jpg";
  }
}

async function ensureLocalStore(): Promise<void> {
  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  for (const file of [LOCAL_DB_FILE, LOCAL_NOTIF_FILE]) {
    try {
      await fs.access(file);
    } catch {
      await fs.writeFile(file, JSON.stringify([], null, 2), "utf8");
    }
  }
}

async function readLocalComplaints(): Promise<ComplaintRecord[]> {
  await ensureLocalStore();
  const raw = await fs.readFile(LOCAL_DB_FILE, "utf8");
  const parsed = JSON.parse(raw) as ComplaintRecord[];
  return Array.isArray(parsed) ? parsed : [];
}

async function writeLocalComplaints(items: ComplaintRecord[]): Promise<void> {
  await ensureLocalStore();
  await fs.writeFile(LOCAL_DB_FILE, JSON.stringify(items, null, 2), "utf8");
}

async function readLocalNotifications(): Promise<NotificationRecord[]> {
  await ensureLocalStore();
  const raw = await fs.readFile(LOCAL_NOTIF_FILE, "utf8");
  const parsed = JSON.parse(raw) as NotificationRecord[];
  return Array.isArray(parsed) ? parsed : [];
}

async function writeLocalNotifications(items: NotificationRecord[]): Promise<void> {
  await ensureLocalStore();
  await fs.writeFile(LOCAL_NOTIF_FILE, JSON.stringify(items, null, 2), "utf8");
}

function mapSupabaseComplaint(
  row: Record<string, unknown>,
  photos: ComplaintPhoto[],
  history: StatusHistoryEntry[]
): ComplaintRecord {
  return {
    id: String(row.id),
    trackingCode: String(row.tracking_code),
    title: String(row.title),
    description: String(row.description),
    category: row.category as DamageCategory,
    severity: row.severity as SeverityLevel,
    language: row.language as Language,
    latitude: (row.latitude as number | null) ?? null,
    longitude: (row.longitude as number | null) ?? null,
    gpsAccuracyMeters: (row.gps_accuracy_meters as number | null) ?? null,
    locationCapturedAt: (row.location_captured_at as string | null) ?? null,
    addressHint: (row.address_hint as string | null) ?? null,
    status: row.status as ComplaintStatus,
    aiGenerated: Boolean(row.ai_generated),
    aiModel: (row.ai_model as string | null) ?? null,
    citizenReviewed: Boolean(row.citizen_reviewed),
    assignedTo: (row.assigned_to as string | null) ?? null,
    citizenName: (row.citizen_name as string | null) ?? null,
    citizenPhone: (row.citizen_phone as string | null) ?? null,
    createdByUserId: (row.created_by_user_id as string | null) ?? null,
    completionClaimedBy: (row.completion_claimed_by as string | null) ?? null,
    completionClaimedAt: (row.completion_claimed_at as string | null) ?? null,
    resolvedVerifiedBy: (row.resolved_verified_by as string | null) ?? null,
    resolvedVerifiedAt: (row.resolved_verified_at as string | null) ?? null,
    reopenedBy: (row.reopened_by as string | null) ?? null,
    reopenedAt: (row.reopened_at as string | null) ?? null,
    reopenCount: Number(row.reopen_count ?? 0),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
    damagePhotos: photos.filter((p) => p.kind === "damage"),
    repairEvidencePhotos: photos.filter((p) => p.kind === "repair_evidence"),
    citizenVerificationPhotos: photos.filter(
      (p) => p.kind === "citizen_verification"
    ),
    citizenReopenPhotos: photos.filter((p) => p.kind === "citizen_reopen"),
    statusHistory: history,
  };
}

function mapSupabasePhoto(
  row: Record<string, unknown>,
  signedUrl: string
): ComplaintPhoto {
  return {
    id: String(row.id),
    complaintId: String(row.complaint_id),
    kind: row.kind as PhotoKind,
    storagePath: String(row.storage_path),
    url: signedUrl,
    mimeType: String(row.mime_type),
    sizeBytes: Number(row.size_bytes),
    caption: (row.caption as string | null) ?? null,
    uploadedBy: row.uploaded_by as "citizen" | "admin",
    createdAt: String(row.created_at),
  };
}

function mapSupabaseHistory(row: Record<string, unknown>): StatusHistoryEntry {
  const rawPhotoIds = Array.isArray(row.photo_ids) ? row.photo_ids : [];
  return {
    id: String(row.id),
    complaintId: String(row.complaint_id),
    fromStatus: (row.from_status as ComplaintStatus | null) ?? null,
    toStatus: row.to_status as ComplaintStatus,
    changedBy: String(row.changed_by),
    actorId: (row.actor_id as string | null) ?? null,
    actorRole:
      (row.actor_role as "citizen" | "admin" | "system" | null) ?? null,
    action: (row.action as string | null) ?? null,
    note: (row.note as string | null) ?? null,
    photoIds: rawPhotoIds.map((v) => String(v)),
    evidencePhotoCount: Number(row.evidence_photo_count ?? 0),
    createdAt: String(row.created_at),
  };
}

function mapSupabaseNotification(
  row: Record<string, unknown>
): NotificationRecord {
  return {
    id: String(row.id),
    recipientUserId: (row.recipient_user_id as string | null) ?? null,
    recipientRole: row.recipient_role as "citizen" | "admin",
    complaintId: String(row.complaint_id),
    eventType: row.event_type as NotificationRecord["eventType"],
    title: String(row.title),
    message: String(row.message),
    readAt: (row.read_at as string | null) ?? null,
    createdAt: String(row.created_at),
  };
}

/**
 * Generates short-lived signed URLs server-side for objects in the private
 * Supabase Storage bucket. Never exposes public URLs or service-role keys.
 */
async function resolveSignedPhotoUrls(
  supabase: NonNullable<ReturnType<typeof getSupabaseServerClient>>,
  storagePaths: string[]
): Promise<Map<string, string>> {
  const urlMap = new Map<string, string>();
  const uniquePaths = Array.from(new Set(storagePaths.filter(Boolean)));
  if (uniquePaths.length === 0) {
    return urlMap;
  }

  const bucket = getSupabaseStorageBucket();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrls(uniquePaths, SIGNED_URL_TTL_SECONDS);

  if (error) {
    throw new RepositoryError(
      `Failed to generate signed URLs for private bucket "${bucket}": ${error.message}`,
      500
    );
  }

  for (const entry of data ?? []) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    } else if (entry.error) {
      console.error(
        `Signed URL error for "${entry.path ?? "unknown"}": ${entry.error}`
      );
    }
  }

  return urlMap;
}

async function createNotification(input: {
  recipientUserId: string | null;
  recipientRole: "citizen" | "admin";
  complaintId: string;
  eventType: NotificationRecord["eventType"];
  title: string;
  message: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const { error } = await supabase.from("notifications").insert({
      id: crypto.randomUUID(),
      recipient_user_id: input.recipientUserId,
      recipient_role: input.recipientRole,
      complaint_id: input.complaintId,
      event_type: input.eventType,
      title: input.title,
      message: input.message,
      read_at: null,
      created_at: now,
    });
    if (error) {
      console.error(`Failed to create notification: ${error.message}`);
    }
    return;
  }

  const all = await readLocalNotifications();
  all.unshift({
    id: crypto.randomUUID(),
    recipientUserId: input.recipientUserId,
    recipientRole: input.recipientRole,
    complaintId: input.complaintId,
    eventType: input.eventType,
    title: input.title,
    message: input.message,
    readAt: null,
    createdAt: now,
  });
  await writeLocalNotifications(all);
}

export async function listNotificationsForUser(
  user: AuthUser
): Promise<NotificationRecord[]> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    let query = supabase
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(50);

    if (user.role === "admin") {
      query = query.or(
        `recipient_role.eq.admin,recipient_user_id.eq.${user.id}`
      );
    } else {
      query = query.eq("recipient_user_id", user.id);
    }

    const { data, error } = await query;
    if (error) {
      throw new RepositoryError(
        `Failed to load notifications: ${error.message}`,
        500
      );
    }
    return (data ?? []).map(mapSupabaseNotification);
  }

  const all = await readLocalNotifications();
  return all.filter((n) =>
    user.role === "admin"
      ? n.recipientRole === "admin" || n.recipientUserId === user.id
      : n.recipientUserId === user.id
  );
}

export async function markNotificationRead(
  notificationId: string,
  user: AuthUser
): Promise<NotificationRecord> {
  const now = new Date().toISOString();
  const supabase = getSupabaseServerClient();

  if (supabase) {
    if (!UUID_REGEX.test(notificationId)) {
      throw new RepositoryError("Notification not found.", 404);
    }

    const { data: existing, error: fetchErr } = await supabase
      .from("notifications")
      .select("*")
      .eq("id", notificationId)
      .maybeSingle();

    if (fetchErr) {
      throw new RepositoryError(
        `Failed to load notification: ${fetchErr.message}`,
        500
      );
    }
    if (!existing) {
      throw new RepositoryError("Notification not found.", 404);
    }

    const canAccess =
      existing.recipient_user_id === user.id ||
      (user.role === "admin" && existing.recipient_role === "admin");

    if (!canAccess) {
      throw new RepositoryError("Forbidden.", 403);
    }

    const { data: updated, error: updErr } = await supabase
      .from("notifications")
      .update({ read_at: now })
      .eq("id", notificationId)
      .select("*")
      .single();

    if (updErr) {
      throw new RepositoryError(
        `Failed to update notification: ${updErr.message}`,
        500
      );
    }
    return mapSupabaseNotification(updated);
  }

  const all = await readLocalNotifications();
  const idx = all.findIndex((n) => n.id === notificationId);
  if (idx === -1) {
    throw new RepositoryError("Notification not found.", 404);
  }
  const canAccess =
    all[idx].recipientUserId === user.id ||
    (user.role === "admin" && all[idx].recipientRole === "admin");
  if (!canAccess) {
    throw new RepositoryError("Forbidden.", 403);
  }
  all[idx].readAt = now;
  await writeLocalNotifications(all);
  return all[idx];
}

export async function listComplaints(options?: {
  status?: string;
  query?: string;
  createdByUserId?: string;
}): Promise<ComplaintRecord[]> {
  const supabase = getSupabaseServerClient();

  let records: ComplaintRecord[];

  if (supabase) {
    let query = supabase
      .from("complaints")
      .select("*")
      .order("created_at", { ascending: false });

    if (options?.status && options.status !== "all") {
      query = query.eq("status", options.status);
    }
    if (options?.createdByUserId) {
      query = query.eq("created_by_user_id", options.createdByUserId);
    }

    const { data: complaintRows, error } = await query;
    if (error) {
      throw new RepositoryError(`Supabase read error: ${error.message}`, 500);
    }

    const ids = (complaintRows ?? []).map((r) => String(r.id));
    if (ids.length === 0) {
      return [];
    }

    const [
      { data: photoRows, error: photoError },
      { data: historyRows, error: historyError },
    ] = await Promise.all([
      supabase
        .from("complaint_photos")
        .select("*")
        .in("complaint_id", ids)
        .order("created_at", { ascending: true }),
      supabase
        .from("complaint_status_history")
        .select("*")
        .in("complaint_id", ids)
        .order("created_at", { ascending: true }),
    ]);

    if (photoError) {
      throw new RepositoryError(
        `Supabase photo read error: ${photoError.message}`,
        500
      );
    }
    if (historyError) {
      throw new RepositoryError(
        `Supabase history read error: ${historyError.message}`,
        500
      );
    }

    const signedUrls = await resolveSignedPhotoUrls(
      supabase,
      (photoRows ?? []).map((row) => String(row.storage_path))
    );

    const photosById = new Map<string, ComplaintPhoto[]>();
    for (const row of photoRows ?? []) {
      const storagePath = String(row.storage_path);
      const mapped = mapSupabasePhoto(row, signedUrls.get(storagePath) ?? "");
      const list = photosById.get(mapped.complaintId) ?? [];
      list.push(mapped);
      photosById.set(mapped.complaintId, list);
    }

    const historyById = new Map<string, StatusHistoryEntry[]>();
    for (const row of historyRows ?? []) {
      const mapped = mapSupabaseHistory(row);
      const list = historyById.get(mapped.complaintId) ?? [];
      list.push(mapped);
      historyById.set(mapped.complaintId, list);
    }

    records = (complaintRows ?? []).map((row) =>
      mapSupabaseComplaint(
        row,
        photosById.get(String(row.id)) ?? [],
        historyById.get(String(row.id)) ?? []
      )
    );
  } else {
    records = (await readLocalComplaints()).sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (options?.status && options.status !== "all") {
      records = records.filter((item) => item.status === options.status);
    }
    if (options?.createdByUserId) {
      records = records.filter(
        (item) => item.createdByUserId === options.createdByUserId
      );
    }
  }

  const q = options?.query?.trim().toLowerCase();
  if (q) {
    records = records.filter(
      (item) =>
        item.trackingCode.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        (item.addressHint?.toLowerCase().includes(q) ?? false)
    );
  }

  return records;
}

export async function getComplaintById(
  id: string
): Promise<ComplaintRecord | null> {
  const supabase = getSupabaseServerClient();

  if (supabase) {
    if (!UUID_REGEX.test(id)) {
      return null;
    }

    const { data: row, error } = await supabase
      .from("complaints")
      .select("*")
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new RepositoryError(`Supabase read error: ${error.message}`, 500);
    }
    if (!row) {
      return null;
    }

    const [
      { data: photoRows, error: photoError },
      { data: historyRows, error: historyError },
    ] = await Promise.all([
      supabase
        .from("complaint_photos")
        .select("*")
        .eq("complaint_id", id)
        .order("created_at", { ascending: true }),
      supabase
        .from("complaint_status_history")
        .select("*")
        .eq("complaint_id", id)
        .order("created_at", { ascending: true }),
    ]);

    if (photoError) {
      throw new RepositoryError(
        `Supabase photo read error: ${photoError.message}`,
        500
      );
    }
    if (historyError) {
      throw new RepositoryError(
        `Supabase history read error: ${historyError.message}`,
        500
      );
    }

    const signedUrls = await resolveSignedPhotoUrls(
      supabase,
      (photoRows ?? []).map((p) => String(p.storage_path))
    );

    return mapSupabaseComplaint(
      row,
      (photoRows ?? []).map((p) =>
        mapSupabasePhoto(p, signedUrls.get(String(p.storage_path)) ?? "")
      ),
      (historyRows ?? []).map(mapSupabaseHistory)
    );
  }

  const all = await readLocalComplaints();
  return all.find((item) => item.id === id) ?? null;
}

async function saveCitizenPhotos(
  complaintId: string,
  kind: Exclude<PhotoKind, "repair_evidence">,
  photos: IncomingPhoto[]
): Promise<ComplaintPhoto[]> {
  if (photos.length === 0) return [];

  const supabase = getSupabaseServerClient();
  const bucket = getSupabaseStorageBucket();
  const saved: ComplaintPhoto[] = [];
  const uploadedPaths: string[] = [];
  const insertedPhotoIds: string[] = [];
  const now = new Date().toISOString();

  try {
    for (const photo of photos) {
      const photoId = crypto.randomUUID();
      const ext = extensionFromMime(photo.mimeType);
      const filename = `${photoId}.${ext}`;
      const storagePath = `${complaintId}/${kind}/${filename}`;

      if (supabase) {
        const { error: uploadErr } = await supabase.storage
          .from(bucket)
          .upload(storagePath, photo.buffer, {
            contentType: photo.mimeType,
            upsert: false,
          });

        if (uploadErr) {
          throw new RepositoryError(
            `Storage upload failed: ${uploadErr.message}`,
            500
          );
        }
        uploadedPaths.push(storagePath);

        const privateRef = `private://${bucket}/${storagePath}`;

        const { data: row, error: dbErr } = await supabase
          .from("complaint_photos")
          .insert({
            id: photoId,
            complaint_id: complaintId,
            kind,
            storage_path: storagePath,
            public_url: privateRef,
            mime_type: photo.mimeType,
            size_bytes: photo.sizeBytes,
            caption: photo.caption ?? null,
            uploaded_by: "citizen",
            created_at: now,
          })
          .select("*")
          .single();

        if (dbErr) {
          throw new RepositoryError(
            `Failed to save photo record: ${dbErr.message}`,
            500
          );
        }
        insertedPhotoIds.push(photoId);

        const signedUrls = await resolveSignedPhotoUrls(supabase, [
          storagePath,
        ]);
        saved.push(mapSupabasePhoto(row, signedUrls.get(storagePath) ?? ""));
      } else {
        const localName = `${complaintId}-${kind}-${filename}`;
        await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
        await fs.writeFile(path.join(LOCAL_UPLOADS_DIR, localName), photo.buffer);

        saved.push({
          id: photoId,
          complaintId,
          kind,
          storagePath: localName,
          url: `/api/local-uploads/${encodeURIComponent(localName)}`,
          mimeType: photo.mimeType,
          sizeBytes: photo.sizeBytes,
          caption: photo.caption ?? null,
          uploadedBy: "citizen",
          createdAt: now,
        });
      }
    }
  } catch (err) {
    if (supabase && insertedPhotoIds.length > 0) {
      await supabase
        .from("complaint_photos")
        .delete()
        .in("id", insertedPhotoIds);
    }
    if (supabase && uploadedPaths.length > 0) {
      await supabase.storage.from(bucket).remove(uploadedPaths);
    }
    throw err;
  }

  return saved;
}

export async function createComplaint(
  input: CreateComplaintInput
): Promise<ComplaintRecord> {
  const id = crypto.randomUUID();
  const trackingCode = generateTrackingCode();
  const now = new Date().toISOString();
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const { data: row, error } = await supabase
      .from("complaints")
      .insert({
        id,
        tracking_code: trackingCode,
        title: input.title,
        description: input.description,
        category: input.category,
        severity: input.severity,
        language: input.language,
        latitude: input.latitude,
        longitude: input.longitude,
        gps_accuracy_meters: input.gpsAccuracyMeters ?? null,
        location_captured_at: input.locationCapturedAt ?? null,
        address_hint: input.addressHint ?? null,
        status: "Submitted",
        ai_generated: input.aiGenerated,
        ai_model: input.aiModel ?? null,
        citizen_reviewed: input.citizenReviewed,
        assigned_to: null,
        citizen_name: input.citizenName,
        citizen_phone: input.citizenPhone,
        created_by_user_id: input.createdBy?.id ?? null,
        reopen_count: 0,
        created_at: now,
        updated_at: now,
      })
      .select("*")
      .single();

    if (error) {
      throw new RepositoryError(
        `Failed to create complaint: ${error.message}`,
        500
      );
    }

    let damagePhotos: ComplaintPhoto[] = [];
    try {
      damagePhotos = await saveCitizenPhotos(id, "damage", input.photos);

      const submitActorName = input.createdBy?.displayName || input.citizenName;
      const submitNote = input.createdBy
        ? input.aiGenerated
          ? `Complaint submitted after citizen review (drafted by ${input.aiModel || "Gemma 4"}).`
          : "Complaint submitted by citizen after review."
        : input.aiGenerated
          ? `Complaint submitted without login/OTP (phone unverified; drafted by ${input.aiModel || "Gemma 4"}).`
          : "Complaint submitted manually without login/OTP (phone unverified).";

      const { data: histRow, error: histErr } = await supabase
        .from("complaint_status_history")
        .insert({
          id: crypto.randomUUID(),
          complaint_id: id,
          from_status: null,
          to_status: "Submitted",
          changed_by: submitActorName,
          actor_id: input.createdBy?.id ?? null,
          actor_role: "citizen",
          action: "complaint_submitted",
          note: submitNote,
          photo_ids: damagePhotos.map((p) => p.id),
          evidence_photo_count: 0,
          created_at: now,
        })
        .select("*")
        .single();

      if (histErr) {
        throw new RepositoryError(
          `Failed to record audit entry: ${histErr.message}`,
          500
        );
      }

      return mapSupabaseComplaint(row, damagePhotos, [
        mapSupabaseHistory(histRow),
      ]);
    } catch (err) {
      const bucket = getSupabaseStorageBucket();
      if (damagePhotos.length > 0) {
        await supabase.storage
          .from(bucket)
          .remove(damagePhotos.map((p) => p.storagePath));
      }
      await supabase.from("complaints").delete().eq("id", id);
      throw err;
    }
  }

  const damagePhotos = await saveCitizenPhotos(id, "damage", input.photos);
  const submitActorName = input.createdBy?.displayName || input.citizenName;
  const submitNote = input.createdBy
    ? input.aiGenerated
      ? `Complaint submitted after citizen review (drafted by ${input.aiModel || "Gemma 4"}).`
      : "Complaint submitted by citizen after review."
    : input.aiGenerated
      ? `Complaint submitted without login/OTP (phone unverified; drafted by ${input.aiModel || "Gemma 4"}).`
      : "Complaint submitted manually without login/OTP (phone unverified).";

  const initialHistory: StatusHistoryEntry = {
    id: crypto.randomUUID(),
    complaintId: id,
    fromStatus: null,
    toStatus: "Submitted",
    changedBy: submitActorName,
    actorId: input.createdBy?.id ?? null,
    actorRole: "citizen",
    action: "complaint_submitted",
    note: submitNote,
    photoIds: damagePhotos.map((p) => p.id),
    evidencePhotoCount: 0,
    createdAt: now,
  };

  const record: ComplaintRecord = {
    id,
    trackingCode,
    title: input.title,
    description: input.description,
    category: input.category,
    severity: input.severity,
    language: input.language,
    latitude: input.latitude,
    longitude: input.longitude,
    gpsAccuracyMeters: input.gpsAccuracyMeters ?? null,
    locationCapturedAt: input.locationCapturedAt ?? null,
    addressHint: input.addressHint ?? null,
    status: "Submitted",
    aiGenerated: input.aiGenerated,
    aiModel: input.aiModel ?? null,
    citizenReviewed: input.citizenReviewed,
    assignedTo: null,
    citizenName: input.citizenName,
    citizenPhone: input.citizenPhone,
    createdByUserId: input.createdBy?.id ?? null,
    completionClaimedBy: null,
    completionClaimedAt: null,
    resolvedVerifiedBy: null,
    resolvedVerifiedAt: null,
    reopenedBy: null,
    reopenedAt: null,
    reopenCount: 0,
    createdAt: now,
    updatedAt: now,
    damagePhotos,
    repairEvidencePhotos: [],
    citizenVerificationPhotos: [],
    citizenReopenPhotos: [],
    statusHistory: [initialHistory],
  };

  const all = await readLocalComplaints();
  all.unshift(record);
  await writeLocalComplaints(all);
  return record;
}

/**
 * Admin clicks "Mark Work Completed".
 * Moves status to `awaiting_citizen_verification` (NEVER `resolved`),
 * records admin ID/timestamp/action, and notifies the original complainant.
 */
export async function markWorkCompletedByAdmin(
  input: MarkWorkCompletedInput
): Promise<ComplaintRecord> {
  if (input.admin.role !== "admin") {
    throw new RepositoryError("Admin role required.", 403);
  }

  const existing = await getComplaintById(input.complaintId);
  if (!existing) {
    throw new RepositoryError("Complaint not found.", 404);
  }

  if (!canAdminMarkWorkCompleted(existing.status)) {
    throw new RepositoryError(
      `Cannot mark work completed from status "${existing.status}". Move it to "In Progress" first (or review a "reopened" complaint).`,
      409
    );
  }

  const now = new Date().toISOString();
  const auditNote =
    input.note?.trim() ||
    "Admin marked work as completed and requested citizen verification.";
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const { error: updateErr } = await supabase
      .from("complaints")
      .update({
        status: "awaiting_citizen_verification",
        completion_claimed_by: input.admin.id,
        completion_claimed_at: now,
        updated_at: now,
      })
      .eq("id", input.complaintId);

    if (updateErr) {
      throw new RepositoryError(
        `Failed to mark work completed: ${updateErr.message}`,
        500
      );
    }

    const { error: histErr } = await supabase
      .from("complaint_status_history")
      .insert({
        id: crypto.randomUUID(),
        complaint_id: input.complaintId,
        from_status: existing.status,
        to_status: "awaiting_citizen_verification",
        changed_by: input.admin.displayName,
        actor_id: input.admin.id,
        actor_role: "admin",
        action: "admin_marked_completed",
        note: auditNote,
        photo_ids: [],
        evidence_photo_count: 0,
        created_at: now,
      });

    if (histErr) {
      await supabase
        .from("complaints")
        .update({
          status: existing.status,
          completion_claimed_by: existing.completionClaimedBy,
          completion_claimed_at: existing.completionClaimedAt,
          updated_at: existing.updatedAt,
        })
        .eq("id", input.complaintId);
      throw new RepositoryError(
        `Failed to write audit history: ${histErr.message}`,
        500
      );
    }

    if (existing.createdByUserId) {
      await createNotification({
        recipientUserId: existing.createdByUserId,
        recipientRole: "citizen",
        complaintId: existing.id,
        eventType: "work_marked_completed",
        title: `Action required: Verify ${existing.trackingCode}`,
        message: `Admin claims "${existing.title}" has been fixed. Please confirm whether the issue is actually resolved or still exists.`,
      });
    }

    const updated = await getComplaintById(input.complaintId);
    if (!updated) {
      throw new RepositoryError("Complaint not found after update.", 404);
    }
    return updated;
  }

  const all = await readLocalComplaints();
  const idx = all.findIndex((item) => item.id === input.complaintId);
  if (idx === -1) {
    throw new RepositoryError("Complaint not found.", 404);
  }
  all[idx].status = "awaiting_citizen_verification";
  all[idx].completionClaimedBy = input.admin.id;
  all[idx].completionClaimedAt = now;
  all[idx].updatedAt = now;
  all[idx].statusHistory.push({
    id: crypto.randomUUID(),
    complaintId: input.complaintId,
    fromStatus: existing.status,
    toStatus: "awaiting_citizen_verification",
    changedBy: input.admin.displayName,
    actorId: input.admin.id,
    actorRole: "admin",
    action: "admin_marked_completed",
    note: auditNote,
    photoIds: [],
    evidencePhotoCount: 0,
    createdAt: now,
  });
  await writeLocalComplaints(all);

  if (existing.createdByUserId) {
    await createNotification({
      recipientUserId: existing.createdByUserId,
      recipientRole: "citizen",
      complaintId: existing.id,
      eventType: "work_marked_completed",
      title: `Action required: Verify ${existing.trackingCode}`,
      message: `Admin claims "${existing.title}" has been fixed. Please confirm whether the issue is actually resolved or still exists.`,
    });
  }

  return all[idx];
}

export async function updateComplaintStatusByAdmin(
  input: AdminStatusUpdateInput
): Promise<ComplaintRecord> {
  if (input.admin.role !== "admin") {
    throw new RepositoryError("Admin role required.", 403);
  }

  if (input.toStatus === "resolved") {
    throw new RepositoryError(
      "Admins cannot directly mark complaints as resolved. Use 'Mark Work Completed' so the original citizen can verify.",
      403
    );
  }

  if (input.toStatus === "reopened") {
    throw new RepositoryError(
      "Only the original citizen can reopen a complaint.",
      403
    );
  }

  if (input.toStatus === "awaiting_citizen_verification") {
    return markWorkCompletedByAdmin({
      complaintId: input.complaintId,
      admin: input.admin,
      note: input.note,
    });
  }

  const existing = await getComplaintById(input.complaintId);
  if (!existing) {
    throw new RepositoryError("Complaint not found.", 404);
  }

  if (
    existing.status === "reopened" &&
    input.toStatus === "Rejected"
  ) {
    throw new RepositoryError(
      "Admins cannot reject, override, or close a citizen-reopened complaint.",
      403
    );
  }

  if (existing.status === "awaiting_citizen_verification") {
    throw new RepositoryError(
      "This complaint is awaiting citizen verification and cannot be changed or rejected by an admin.",
      403
    );
  }

  if (!canAdminTransitionStatus(existing.status, input.toStatus)) {
    throw new RepositoryError(
      `Invalid admin status transition from "${existing.status}" to "${input.toStatus}".`,
      409
    );
  }

  const now = new Date().toISOString();
  const assignedToValue =
    input.assignedTo && input.assignedTo.trim().length > 0
      ? input.assignedTo.trim()
      : existing.assignedTo;
  const supabase = getSupabaseServerClient();

  if (supabase) {
    const { error: updateErr } = await supabase
      .from("complaints")
      .update({
        status: input.toStatus,
        assigned_to: assignedToValue,
        updated_at: now,
      })
      .eq("id", input.complaintId);

    if (updateErr) {
      throw new RepositoryError(
        `Failed to update status: ${updateErr.message}`,
        500
      );
    }

    const { error: histErr } = await supabase
      .from("complaint_status_history")
      .insert({
        id: crypto.randomUUID(),
        complaint_id: input.complaintId,
        from_status: existing.status,
        to_status: input.toStatus,
        changed_by: input.admin.displayName,
        actor_id: input.admin.id,
        actor_role: "admin",
        action: "status_updated",
        note: input.note,
        photo_ids: [],
        evidence_photo_count: 0,
        created_at: now,
      });

    if (histErr) {
      await supabase
        .from("complaints")
        .update({
          status: existing.status,
          assigned_to: existing.assignedTo,
          updated_at: existing.updatedAt,
        })
        .eq("id", input.complaintId);
      throw new RepositoryError(
        `Failed to write audit history: ${histErr.message}`,
        500
      );
    }

    const updated = await getComplaintById(input.complaintId);
    if (!updated) {
      throw new RepositoryError("Complaint not found after status update.", 404);
    }
    return updated;
  }

  const all = await readLocalComplaints();
  const idx = all.findIndex((item) => item.id === input.complaintId);
  if (idx === -1) {
    throw new RepositoryError("Complaint not found.", 404);
  }
  all[idx].status = input.toStatus;
  all[idx].assignedTo = assignedToValue;
  all[idx].updatedAt = now;
  all[idx].statusHistory.push({
    id: crypto.randomUUID(),
    complaintId: input.complaintId,
    fromStatus: existing.status,
    toStatus: input.toStatus,
    changedBy: input.admin.displayName,
    actorId: input.admin.id,
    actorRole: "admin",
    action: "status_updated",
    note: input.note,
    photoIds: [],
    evidencePhotoCount: 0,
    createdAt: now,
  });
  await writeLocalComplaints(all);
  return all[idx];
}

/**
 * Citizen verifies whether the admin-claimed fix actually resolved the issue.
 * Strictly enforces: authenticated user MUST be `complaint.createdByUserId`
 * and status MUST be `awaiting_citizen_verification`.
 */
export async function verifyComplaintByCitizen(
  input: CitizenVerifyInput
): Promise<ComplaintRecord> {
  const existing = await getComplaintById(input.complaintId);
  if (!existing) {
    throw new RepositoryError("Complaint not found.", 404);
  }

  if (
    !existing.createdByUserId ||
    existing.createdByUserId !== input.citizen.id
  ) {
    throw new RepositoryError(
      "Forbidden: only the citizen who originally submitted this complaint can verify or reopen it.",
      403
    );
  }

  if (!canCitizenVerify(existing.status)) {
    throw new RepositoryError(
      `This complaint cannot be verified right now (current status: "${existing.status}").`,
      409
    );
  }

  const photoKind: Exclude<PhotoKind, "repair_evidence"> =
    input.decision === "resolved" ? "citizen_verification" : "citizen_reopen";
  const uploadedPhotos =
    input.photos && input.photos.length > 0
      ? await saveCitizenPhotos(input.complaintId, photoKind, input.photos)
      : [];

  const now = new Date().toISOString();
  const auditAction =
    input.decision === "resolved"
      ? "citizen_verified_resolved"
      : "citizen_reopened";
  const auditNote =
    input.note?.trim() ||
    (input.decision === "resolved"
      ? "Original citizen confirmed the issue is resolved."
      : "Original citizen reported the problem still exists and reopened the complaint.");
  const nextReopenCount =
    input.decision === "reopened"
      ? existing.reopenCount + 1
      : existing.reopenCount;
  const photoIds = uploadedPhotos.map((p) => p.id);

  const supabase = getSupabaseServerClient();

  if (supabase) {
    const updatePayload =
      input.decision === "resolved"
        ? {
            status: "resolved",
            resolved_verified_by: input.citizen.id,
            resolved_verified_at: now,
            updated_at: now,
          }
        : {
            status: "reopened",
            reopened_by: input.citizen.id,
            reopened_at: now,
            reopen_count: nextReopenCount,
            updated_at: now,
          };

    const { error: updateErr } = await supabase
      .from("complaints")
      .update(updatePayload)
      .eq("id", input.complaintId);

    if (updateErr) {
      if (uploadedPhotos.length > 0) {
        await supabase
          .from("complaint_photos")
          .delete()
          .in("id", photoIds);
        await supabase.storage
          .from(getSupabaseStorageBucket())
          .remove(uploadedPhotos.map((p) => p.storagePath));
      }
      throw new RepositoryError(
        `Failed to record citizen verification: ${updateErr.message}`,
        500
      );
    }

    const { error: histErr } = await supabase
      .from("complaint_status_history")
      .insert({
        id: crypto.randomUUID(),
        complaint_id: input.complaintId,
        from_status: existing.status,
        to_status: input.decision,
        changed_by: input.citizen.displayName,
        actor_id: input.citizen.id,
        actor_role: "citizen",
        action: auditAction,
        note: auditNote,
        photo_ids: photoIds,
        evidence_photo_count: uploadedPhotos.length,
        created_at: now,
      });

    if (histErr) {
      await supabase
        .from("complaints")
        .update({
          status: existing.status,
          resolved_verified_by: existing.resolvedVerifiedBy,
          resolved_verified_at: existing.resolvedVerifiedAt,
          reopened_by: existing.reopenedBy,
          reopened_at: existing.reopenedAt,
          reopen_count: existing.reopenCount,
          updated_at: existing.updatedAt,
        })
        .eq("id", input.complaintId);
      throw new RepositoryError(
        `Failed to write audit history: ${histErr.message}`,
        500
      );
    }

    await createNotification({
      recipientUserId: null,
      recipientRole: "admin",
      complaintId: existing.id,
      eventType:
        input.decision === "resolved"
          ? "complaint_resolved"
          : "complaint_reopened",
      title:
        input.decision === "resolved"
          ? `Citizen verified resolution: ${existing.trackingCode}`
          : `Complaint reopened by citizen: ${existing.trackingCode}`,
      message:
        input.decision === "resolved"
          ? `The original citizen confirmed "${existing.title}" is resolved.`
          : `The original citizen reported that "${existing.title}" still exists. Please review and complete the repair before requesting verification again.`,
    });

    const updated = await getComplaintById(input.complaintId);
    if (!updated) {
      throw new RepositoryError("Complaint not found after verification.", 404);
    }
    return updated;
  }

  const all = await readLocalComplaints();
  const idx = all.findIndex((item) => item.id === input.complaintId);
  if (idx === -1) {
    throw new RepositoryError("Complaint not found.", 404);
  }
  all[idx].status = input.decision;
  all[idx].updatedAt = now;
  if (input.decision === "resolved") {
    all[idx].resolvedVerifiedBy = input.citizen.id;
    all[idx].resolvedVerifiedAt = now;
    all[idx].citizenVerificationPhotos.push(...uploadedPhotos);
  } else {
    all[idx].reopenedBy = input.citizen.id;
    all[idx].reopenedAt = now;
    all[idx].reopenCount = nextReopenCount;
    all[idx].citizenReopenPhotos.push(...uploadedPhotos);
  }
  all[idx].statusHistory.push({
    id: crypto.randomUUID(),
    complaintId: input.complaintId,
    fromStatus: existing.status,
    toStatus: input.decision,
    changedBy: input.citizen.displayName,
    actorId: input.citizen.id,
    actorRole: "citizen",
    action: auditAction,
    note: auditNote,
    photoIds,
    evidencePhotoCount: uploadedPhotos.length,
    createdAt: now,
  });
  await writeLocalComplaints(all);

  await createNotification({
    recipientUserId: null,
    recipientRole: "admin",
    complaintId: existing.id,
    eventType:
      input.decision === "resolved"
        ? "complaint_resolved"
        : "complaint_reopened",
    title:
      input.decision === "resolved"
        ? `Citizen verified resolution: ${existing.trackingCode}`
        : `Complaint reopened by citizen: ${existing.trackingCode}`,
    message:
      input.decision === "resolved"
        ? `The original citizen confirmed "${existing.title}" is resolved.`
        : `The original citizen reported that "${existing.title}" still exists. Please review and complete the repair before requesting verification again.`,
  });

  return all[idx];
}

export async function readLocalUploadFile(filename: string): Promise<{
  buffer: Buffer;
  contentType: string;
} | null> {
  const safeName = path.basename(filename);
  if (safeName !== filename || !safeName || safeName.includes("..")) {
    return null;
  }

  const target = path.join(LOCAL_UPLOADS_DIR, safeName);
  try {
    const buffer = await fs.readFile(target);
    const ext = path.extname(safeName).toLowerCase();
    const contentType =
      ext === ".png"
        ? "image/png"
        : ext === ".webp"
          ? "image/webp"
          : "image/jpeg";
    return { buffer, contentType };
  } catch {
    return null;
  }
}
