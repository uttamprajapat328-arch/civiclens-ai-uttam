"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  Loader2,
  MapPin,
  Sparkles,
} from "lucide-react";
import { AuditTimeline } from "@/components/AuditTimeline";
import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import {
  MobilePhotoPicker,
  type SelectedPhotoItem,
} from "@/components/MobilePhotoPicker";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SeverityBadge, StatusBadge } from "@/components/StatusBadge";
import {
  MAX_CITIZEN_VERIFICATION_PHOTOS,
  type ComplaintRecord,
} from "@/lib/types";

export default function ComplaintDetailPage() {
  const params = useParams<{ id: string }>();
  const { t } = useLanguage();
  const { user } = useAuth();
  const [complaint, setComplaint] = useState<ComplaintRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [verifyNote, setVerifyNote] = useState("");
  const [verifyPhotos, setVerifyPhotos] = useState<SelectedPhotoItem[]>([]);
  const [verifyPhotoError, setVerifyPhotoError] = useState<string | null>(null);
  const [verifySubmitting, setVerifySubmitting] = useState<
    "resolved" | "reopened" | null
  >(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [verifySuccess, setVerifySuccess] = useState<string | null>(null);

  const verifyPhotosRef = useRef<SelectedPhotoItem[]>([]);
  useEffect(() => {
    verifyPhotosRef.current = verifyPhotos;
  }, [verifyPhotos]);
  useEffect(() => {
    return () => {
      verifyPhotosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const loadComplaint = useCallback(async () => {
    if (!params?.id) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/complaints/${params.id}`, {
        cache: "no-store",
      });
      const data = (await res.json()) as {
        complaint?: ComplaintRecord;
        error?: string;
      };
      if (!res.ok || !data.complaint) {
        setError(data.error || t.complaints.notFound);
        return;
      }
      setComplaint(data.complaint);
    } catch {
      setError("Network error while loading complaint.");
    } finally {
      setLoading(false);
    }
  }, [params?.id, t.complaints.notFound]);

  useEffect(() => {
    loadComplaint();
  }, [loadComplaint]);

  const handleVerifyDecision = async (decision: "resolved" | "reopened") => {
    if (!complaint) return;
    setVerifySubmitting(decision);
    setVerifyError(null);
    setVerifySuccess(null);

    try {
      const formData = new FormData();
      formData.append("decision", decision);
      if (verifyNote.trim()) {
        formData.append("note", verifyNote.trim());
      }
      verifyPhotos.forEach((item) => formData.append("photos", item.file));

      const res = await fetch(`/api/complaints/${complaint.id}/verify`, {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        complaint?: ComplaintRecord;
        error?: string;
      };
      if (!res.ok || !data.complaint) {
        setVerifyError(data.error || "Unable to submit verification.");
        return;
      }

      setComplaint(data.complaint);
      setVerifyNote("");
      verifyPhotos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
      setVerifyPhotos([]);
      setVerifyPhotoError(null);
      setVerifySuccess(
        decision === "resolved"
          ? "Thank you! Your confirmation closed this complaint as resolved."
          : "Complaint reopened immediately and admins have been notified in-app."
      );
    } catch {
      setVerifyError("Network error while submitting verification.");
    } finally {
      setVerifySubmitting(null);
    }
  };

  const isOriginalOwner =
    Boolean(user) &&
    Boolean(complaint?.createdByUserId) &&
    user?.id === complaint?.createdByUserId;

  const citizenSubmittedPhotos = [
    ...(complaint?.citizenVerificationPhotos ?? []),
    ...(complaint?.citizenReopenPhotos ?? []),
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6">
        <Link
          href="/complaints"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:text-blue-900"
        >
          <ArrowLeft className="h-4 w-4" />
          {t.nav.track}
        </Link>

        {loading ? (
          <div className="mt-16 flex justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-700" />
          </div>
        ) : error || !complaint ? (
          <div className="mt-6 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800">
            {error || t.complaints.notFound}
          </div>
        ) : (
          <div className="mt-5 space-y-6">
            {/* Summary header */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="font-mono text-sm font-bold text-blue-700">
                  {complaint.trackingCode}
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <SeverityBadge severity={complaint.severity} />
                  <StatusBadge status={complaint.status} />
                </div>
              </div>
              <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
                {complaint.title}
              </h1>
              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>
                  {t.complaints.submittedOn}:{" "}
                  {new Date(complaint.createdAt).toLocaleString()}
                </span>
                {complaint.citizenName && (
                  <span className="font-medium text-slate-700">
                    Reported by: {complaint.citizenName}
                  </span>
                )}
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                  {t.categoryLabels[complaint.category]}
                </span>
                {complaint.reopenCount > 0 && (
                  <span className="rounded-full border border-orange-200 bg-orange-50 px-2.5 py-0.5 font-semibold text-orange-800">
                    Reopened {complaint.reopenCount}x
                  </span>
                )}
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-semibold ${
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

              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t.complaints.descriptionTitle}
                </h2>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                  {complaint.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-4 text-sm text-slate-700">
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
            </div>

            {verifySuccess && (
              <div className="flex items-start gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-medium text-emerald-900">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                <span>{verifySuccess}</span>
              </div>
            )}

            {/* Citizen Verification Panel */}
            {complaint.status === "awaiting_citizen_verification" && (
              <section className="rounded-2xl border-2 border-violet-300 bg-violet-50/70 p-6 shadow-xs">
                <h2 className="text-lg font-bold text-violet-950">
                  Citizen Verification Required
                </h2>
                <p className="mt-1 text-sm text-violet-900">
                  The municipal admin marked work on this complaint as completed.
                  Only the original complainant can confirm whether it is actually resolved.
                </p>

                {isOriginalOwner ? (
                  <div className="mt-4 space-y-4">
                    <div>
                      <label
                        htmlFor="verify-note"
                        className="block text-xs font-semibold text-slate-800"
                      >
                        Optional Note
                      </label>
                      <textarea
                        id="verify-note"
                        rows={2}
                        maxLength={500}
                        value={verifyNote}
                        onChange={(e) => setVerifyNote(e.target.value)}
                        placeholder="Add feedback about the repair (optional)..."
                        className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                      />
                    </div>

                    <div>
                      <p className="mb-2 text-xs font-semibold text-slate-800">
                        Optional Photos (max {MAX_CITIZEN_VERIFICATION_PHOTOS})
                      </p>
                      <MobilePhotoPicker
                        photos={verifyPhotos}
                        onChange={setVerifyPhotos}
                        maxPhotos={MAX_CITIZEN_VERIFICATION_PHOTOS}
                        error={verifyPhotoError}
                        onError={setVerifyPhotoError}
                        disabled={verifySubmitting !== null}
                        compact
                        altPrefix="Verification photo"
                      />
                    </div>

                    {verifyError && (
                      <p className="text-xs font-semibold text-rose-700" role="alert">
                        {verifyError}
                      </p>
                    )}

                    <div className="flex flex-col gap-3 sm:flex-row">
                      <button
                        type="button"
                        disabled={verifySubmitting !== null}
                        onClick={() => handleVerifyDecision("resolved")}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                      >
                        {verifySubmitting === "resolved" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                        Yes, Issue Resolved
                      </button>
                      <button
                        type="button"
                        disabled={verifySubmitting !== null}
                        onClick={() => handleVerifyDecision("reopened")}
                        className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-700 disabled:opacity-60"
                      >
                        {verifySubmitting === "reopened" ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <AlertTriangle className="h-4 w-4" />
                        )}
                        No, Problem Still Exists
                      </button>
                    </div>
                  </div>
                ) : !complaint.createdByUserId ? (
                  <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 sm:text-sm">
                    <p className="font-semibold">
                      Self-service resolution verification unavailable
                    </p>
                    <p className="mt-1">
                      This complaint was submitted without verified citizen login
                      or SMS OTP. Its contact phone number is{" "}
                      <strong>unverified</strong>, so resolution confirmation is
                      disabled to prevent unauthorized visitors from closing or
                      reopening it.
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl border border-violet-200 bg-white p-3.5 text-xs font-medium text-slate-700">
                    Only the authenticated citizen account that originally
                    submitted this complaint can verify or reopen it.
                  </p>
                )}
              </section>
            )}

            {/* Photos */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  {t.complaints.photosLabel} ({complaint.damagePhotos.length})
                </h2>
                <div className="mt-3 grid grid-cols-2 gap-3">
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
                        alt={`Damage photo ${idx + 1}`}
                        className="h-40 w-full object-cover"
                      />
                    </a>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
                <h2 className="text-base font-bold text-slate-900">
                  Citizen Verification Photos ({citizenSubmittedPhotos.length})
                </h2>
                {citizenSubmittedPhotos.length === 0 ? (
                  <p className="mt-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-5 text-sm text-slate-500">
                    No optional verification or reopen photos uploaded by the citizen.
                  </p>
                ) : (
                  <div className="mt-3 grid grid-cols-2 gap-3">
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
                            alt={`Citizen photo ${idx + 1}`}
                            className="h-40 w-full object-cover"
                          />
                        </a>
                        <p className="bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700">
                          {photo.kind === "citizen_verification"
                            ? "Citizen confirmation"
                            : "Citizen reopen photo"}
                        </p>
                      </div>
                    ))}
                  </div>
                )}

                {complaint.repairEvidencePhotos.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-4">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Historical Admin Photo(s) (Read-Only Archive)
                    </h3>
                    <div className="mt-2 grid grid-cols-2 gap-2.5">
                      {complaint.repairEvidencePhotos.map((photo, idx) => (
                        <a
                          key={photo.id}
                          href={photo.url}
                          target="_blank"
                          rel="noreferrer"
                          className="overflow-hidden rounded-xl border border-slate-200"
                        >
                          <img
                            src={photo.url}
                            alt={`Historical admin archive ${idx + 1}`}
                            className="h-28 w-full object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            </div>

            {/* Audit History */}
            <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <h2 className="mb-4 text-lg font-bold text-slate-900">
                {t.complaints.auditHistoryTitle}
              </h2>
              <AuditTimeline entries={complaint.statusHistory} />
            </section>
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
