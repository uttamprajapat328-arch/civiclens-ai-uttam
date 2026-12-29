"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ExternalLink,
  Loader2,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AuditTimeline } from "@/components/AuditTimeline";
import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { SeverityBadge, StatusBadge } from "@/components/StatusBadge";
import {
  ADMIN_ALLOWED_TRANSITIONS,
  canAdminMarkWorkCompleted,
} from "@/lib/status";
import type {
  BackendHealthStatus,
  ComplaintRecord,
  ComplaintStatus,
} from "@/lib/types";

export default function AdminComplaintManagePage() {
  const params = useParams<{ id: string }>();
  const { t } = useLanguage();
  const { user } = useAuth();

  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [adminKey, setAdminKey] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [nextStatus, setNextStatus] = useState<ComplaintStatus | "">("");
  const [auditNote, setAuditNote] = useState("");
  const [completionNote, setCompletionNote] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [markingComplete, setMarkingComplete] = useState(false);

  const loadComplaint = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const [compRes, healthRes] = await Promise.all([
        fetch(`/api/complaints/${params.id}`, { cache: "no-store" }),
        fetch("/api/health"),
      ]);
      const data = (await compRes.json()) as {
        complaint?: ComplaintRecord;
        error?: string;
      };
      if (!compRes.ok || !data.complaint) {
        setLoadError(data.error || t.complaints.notFound);
        return;
      }
      setComplaint(data.complaint);
      setAssignedTo(data.complaint.assignedTo || "");
      const transitions = ADMIN_ALLOWED_TRANSITIONS[data.complaint.status].filter(
        (s) => s !== "awaiting_citizen_verification"
      );
      setNextStatus(transitions[0] ?? "");
      if (healthRes.ok) {
        setHealth((await healthRes.json()) as BackendHealthStatus);
      }
    } catch {
      setLoadError("Network error while loading complaint.");
    } finally {
      setLoading(false);
    }
  }, [params?.id, t.complaints.notFound]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  const handleMarkWorkCompleted = async () => {
    if (!complaint) return;
    setActionError(null);
    setActionSuccess(null);
    setMarkingComplete(true);

    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (adminKey.trim()) headers["x-admin-key"] = adminKey.trim();

      const res = await fetch(`/api/complaints/${complaint.id}/complete`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          note: completionNote.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        complaint?: ComplaintRecord;
        error?: string;
      };
      if (!res.ok || !data.complaint) {
        setActionError(data.error || "Unable to mark work completed.");
        return;
      }

      setComplaint(data.complaint);
      setCompletionNote("");
      setNextStatus("");
      setActionSuccess(
        "Marked as awaiting_citizen_verification. The original citizen has been notified in-app."
      );
    } catch {
      setActionError("Network error while marking work completed.");
    } finally {
      setMarkingComplete(false);
    }
  };

  const handleUpdateStatus = async () => {
    if (!complaint || !nextStatus) return;
    setActionError(null);
    setActionSuccess(null);

    if (auditNote.trim().length < 3) {
      setActionError("Please enter a short audit note (minimum 3 characters).");
      return;
    }

    setUpdatingStatus(true);
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (adminKey.trim()) headers["x-admin-key"] = adminKey.trim();

      const res = await fetch(`/api/complaints/${complaint.id}/status`, {
        method: "PATCH",
        headers,
        body: JSON.stringify({
          toStatus: nextStatus,
          note: auditNote.trim(),
          assignedTo: assignedTo.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        complaint?: ComplaintRecord;
        error?: string;
      };
      if (!res.ok || !data.complaint) {
        setActionError(data.error || "Unable to update status.");
        return;
      }

      setComplaint(data.complaint);
      const nextAllowed = ADMIN_ALLOWED_TRANSITIONS[data.complaint.status].filter(
        (s) => s !== "awaiting_citizen_verification"
      );
      setNextStatus(nextAllowed[0] ?? "");
      setAuditNote("");
      setActionSuccess(`Status updated to ${data.complaint.status}.`);
    } catch {
      setActionError("Network error while updating status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-blue-700" />
      </div>
    );
  }

  if (loadError || !complaint) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
        {loadError || t.complaints.notFound}
      </div>
    );
  }

  const isAdmin = user?.role === "admin";
  const canComplete = canAdminMarkWorkCompleted(complaint.status);
  const dropdownStatuses = ADMIN_ALLOWED_TRANSITIONS[complaint.status].filter(
    (s) => s !== "awaiting_citizen_verification"
  );
  const citizenSubmittedPhotos = [
    ...complaint.citizenVerificationPhotos,
    ...complaint.citizenReopenPhotos,
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/admin"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-800 hover:text-blue-950"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.nav.admin}
        </Link>
        <span className="font-mono text-sm font-bold text-blue-700">
          {complaint.trackingCode}
        </span>
      </div>

      {isAdmin && health?.adminGuard.enabled && (
        <div className="rounded-2xl border border-blue-200 bg-blue-50 p-4">
          <label
            htmlFor="admin-key-input"
            className="block text-xs font-bold uppercase tracking-wide text-blue-900"
          >
            {t.admin.adminKeyLabel}
          </label>
          <input
            id="admin-key-input"
            type="password"
            value={adminKey}
            onChange={(e) => setAdminKey(e.target.value)}
            placeholder={t.admin.adminKeyPlaceholder}
            className="mt-1.5 w-full max-w-sm rounded-xl border border-blue-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
          />
          <p className="mt-1 text-xs text-blue-800">{t.admin.adminKeyHint}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 columns: Details, Photos, Audit */}
        <div className="space-y-6 lg:col-span-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <SeverityBadge severity={complaint.severity} />
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                  {t.categoryLabels[complaint.category]}
                </span>
                {complaint.reopenCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                    <RotateCcw className="h-3 w-3" />
                    Reopened {complaint.reopenCount}x
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                    complaint.aiGenerated
                      ? "border-blue-200 bg-blue-50 text-blue-800"
                      : "border-slate-200 bg-slate-50 text-slate-700"
                  }`}
                >
                  {complaint.aiGenerated && <Sparkles className="h-3 w-3" />}
                  {complaint.aiGenerated
                    ? `${t.complaints.aiBadge}${complaint.aiModel ? ` (${complaint.aiModel})` : ""}`
                    : t.complaints.manualBadge}
                </span>
              </div>
              <StatusBadge status={complaint.status} />
            </div>

            <h1 className="mt-3 text-xl font-extrabold text-slate-900 sm:text-2xl">
              {complaint.title}
            </h1>
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {complaint.description}
            </p>

            {(complaint.citizenName || complaint.citizenPhone) && (
              <div className="mt-4 rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs sm:text-sm">
                <p className="font-semibold text-blue-950">
                  Submitted By (Admin-Only Contact Info)
                </p>
                <p className="mt-1 text-slate-800">
                  <span className="font-semibold">
                    {complaint.citizenName || "Unknown"}
                  </span>
                  {complaint.citizenPhone ? (
                    <>
                      {" "}·{" "}
                      <a
                        href={`tel:${complaint.citizenPhone}`}
                        className="font-mono font-semibold text-blue-700 hover:underline"
                      >
                        {complaint.citizenPhone}
                      </a>
                    </>
                  ) : null}
                  {!complaint.createdByUserId && (
                    <span className="ml-2 rounded-full border border-amber-300 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                      Unverified (no OTP login)
                    </span>
                  )}
                </p>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-slate-100 pt-4 text-sm text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-4 w-4 text-blue-700" />
                {complaint.latitude != null && complaint.longitude != null
                  ? `${complaint.latitude.toFixed(6)}, ${complaint.longitude.toFixed(6)}`
                  : t.report.noGpsText}
              </span>
              {complaint.addressHint && (
                <span className="text-slate-600">{complaint.addressHint}</span>
              )}
              {complaint.latitude != null && complaint.longitude != null && (
                <a
                  href={`https://www.openstreetmap.org/?mlat=${complaint.latitude}&mlon=${complaint.longitude}#map=17/${complaint.latitude}/${complaint.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                >
                  {t.complaints.openMap}
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">
                Original Citizen Photos ({complaint.damagePhotos.length})
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                {complaint.damagePhotos.map((photo, idx) => (
                  <a
                    key={photo.id}
                    href={photo.url}
                    target="_blank"
                    rel="noreferrer"
                    className="overflow-hidden rounded-xl border border-slate-200"
                  >
                    <img
                      src={photo.url}
                      alt={`Damage ${idx + 1}`}
                      className="h-32 w-full object-cover"
                    />
                  </a>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
              <h2 className="text-sm font-bold text-slate-900">
                Citizen Verification Photos ({citizenSubmittedPhotos.length})
              </h2>
              {citizenSubmittedPhotos.length === 0 ? (
                <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs text-slate-500">
                  No optional verification or reopen photos submitted by the citizen yet.
                </p>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {citizenSubmittedPhotos.map((photo, idx) => (
                    <div
                      key={photo.id}
                      className={`overflow-hidden rounded-xl border ${
                        photo.kind === "citizen_verification"
                          ? "border-emerald-200"
                          : "border-orange-200"
                      }`}
                    >
                      <a href={photo.url} target="_blank" rel="noreferrer">
                        <img
                          src={photo.url}
                          alt={`Citizen feedback ${idx + 1}`}
                          className="h-28 w-full object-cover"
                        />
                      </a>
                      <p className="bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700">
                        {photo.kind === "citizen_verification"
                          ? "Confirmed resolved"
                          : "Reported still broken"}
                      </p>
                    </div>
                  ))}
                </div>
              )}

              {complaint.repairEvidencePhotos.length > 0 && (
                <p className="mt-3 text-[11px] text-slate-500">
                  {complaint.repairEvidencePhotos.length} historical admin photo(s) archived read-only. New admin photo uploads are disabled.
                </p>
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <h2 className="mb-4 text-base font-bold text-slate-900">
              {t.complaints.auditHistoryTitle}
            </h2>
            <AuditTimeline entries={complaint.statusHistory} />
          </section>
        </div>

        {/* Right column: Mark Work Completed + Allowed Admin Status Transitions */}
        <div className="space-y-6">
          {actionError && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-medium text-rose-800">
              {actionError}
            </div>
          )}
          {actionSuccess && (
            <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
          )}

          {/* Mark Work Completed panel */}
          <section className="rounded-2xl border border-blue-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Completion Claim
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Admin cannot upload resolution photos or directly resolve complaints.
              Click below to move status to{" "}
              <code className="rounded bg-slate-100 px-1 font-mono text-[11px]">
                awaiting_citizen_verification
              </code>{" "}
              and notify the original citizen.
            </p>

            {complaint.status === "awaiting_citizen_verification" && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-violet-200 bg-violet-50 p-3 text-xs text-violet-900">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Awaiting verification from the original citizen. You cannot
                  close or reject this complaint.
                </span>
              </div>
            )}

            {complaint.status === "reopened" && (
              <div className="mt-3 flex items-start gap-2 rounded-xl border border-orange-300 bg-orange-50 p-3 text-xs text-orange-900">
                <RotateCcw className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  The citizen reopened this complaint. You cannot reject or
                  override it — complete the repair and request verification again.
                </span>
              </div>
            )}

            {canComplete && (
              <div className="mt-4 space-y-3">
                <textarea
                  rows={2}
                  maxLength={500}
                  value={completionNote}
                  onChange={(e) => setCompletionNote(e.target.value)}
                  placeholder="Optional note describing the completed repair..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
                <button
                  type="button"
                  onClick={handleMarkWorkCompleted}
                  disabled={!isAdmin || markingComplete}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {markingComplete ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  Mark Work Completed
                </button>
              </div>
            )}
          </section>

          {/* Status transition */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              {t.admin.statusControlTitle}
            </h2>

            {dropdownStatuses.length === 0 ? (
              <p className="mt-3 rounded-xl bg-slate-50 p-3.5 text-xs text-slate-600">
                No other admin status transitions are available in{" "}
                <strong>{t.statusLabels[complaint.status]}</strong>.
              </p>
            ) : (
              <div className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="next-status"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.admin.nextStatusLabel}
                  </label>
                  <select
                    id="next-status"
                    value={nextStatus}
                    onChange={(e) =>
                      setNextStatus(e.target.value as ComplaintStatus)
                    }
                    className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  >
                    {dropdownStatuses.map((status) => (
                      <option key={status} value={status}>
                        {t.statusLabels[status]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="assigned-to"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.admin.assignedToLabel}
                  </label>
                  <input
                    id="assigned-to"
                    type="text"
                    maxLength={100}
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value)}
                    placeholder={t.admin.assignedToPlaceholder}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <div>
                  <label
                    htmlFor="audit-note"
                    className="block text-xs font-semibold text-slate-700"
                  >
                    {t.admin.auditNoteLabel}
                  </label>
                  <textarea
                    id="audit-note"
                    rows={3}
                    maxLength={500}
                    value={auditNote}
                    onChange={(e) => setAuditNote(e.target.value)}
                    placeholder={t.admin.auditNotePlaceholder}
                    className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="button"
                  onClick={handleUpdateStatus}
                  disabled={!isAdmin || updatingStatus}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {updatingStatus ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ShieldCheck className="h-4 w-4" />
                  )}
                  {updatingStatus
                    ? t.admin.updatingStatus
                    : t.admin.updateStatusBtn}
                </button>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
