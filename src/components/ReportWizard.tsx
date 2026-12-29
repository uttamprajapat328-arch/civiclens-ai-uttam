"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Sparkles,
  User,
} from "lucide-react";
import {
  DAMAGE_CATEGORIES,
  MAX_COMPLAINT_PHOTOS,
  SEVERITY_LEVELS,
  type ComplaintRecord,
  type DamageCategory,
  type SeverityLevel,
} from "@/lib/types";
import { normalizeIndianMobile } from "@/lib/validation";
import { useLanguage } from "./LanguageProvider";
import {
  MobilePhotoPicker,
  type SelectedPhotoItem,
} from "./MobilePhotoPicker";

interface GpsState {
  latitude: number;
  longitude: number;
  accuracyMeters: number | null;
  capturedAt: string;
}

export function ReportWizard() {
  const { language, t } = useLanguage();
  const [step, setStep] = useState<1 | 2 | 3>(1);

  const [citizenName, setCitizenName] = useState("");
  const [citizenPhone, setCitizenPhone] = useState("");

  const [photos, setPhotos] = useState<SelectedPhotoItem[]>([]);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const [gps, setGps] = useState<GpsState | null>(null);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsMessage, setGpsMessage] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);
  const [addressHint, setAddressHint] = useState("");

  const [analyzing, setAnalyzing] = useState(false);
  const [aiStatus, setAiStatus] = useState<
    | { kind: "idle" }
    | { kind: "not-configured"; message: string }
    | { kind: "error"; message: string }
    | { kind: "success"; model: string; observations: string[] }
  >({ kind: "idle" });

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<DamageCategory>("pothole");
  const [severity, setSeverity] = useState<SeverityLevel>("medium");
  const [description, setDescription] = useState("");
  const [aiGenerated, setAiGenerated] = useState(false);
  const [aiModel, setAiModel] = useState<string | null>(null);

  const [confirmed, setConfirmed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] =
    useState<ComplaintRecord | null>(null);

  const photosRef = useRef<SelectedPhotoItem[]>([]);
  useEffect(() => {
    photosRef.current = photos;
  }, [photos]);

  useEffect(() => {
    return () => {
      photosRef.current.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    };
  }, []);

  const handleCaptureGps = () => {
    setGpsMessage(null);
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setGpsMessage({ type: "error", text: t.report.gpsUnavailable });
      return;
    }

    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGps({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracyMeters: Number.isFinite(position.coords.accuracy)
            ? Math.round(position.coords.accuracy)
            : null,
          capturedAt: new Date(position.timestamp).toISOString(),
        });
        setGpsMessage({ type: "success", text: t.report.gpsCaptured });
        setGpsLoading(false);
      },
      (err) => {
        setGpsLoading(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsMessage({ type: "error", text: t.report.gpsDenied });
        } else {
          setGpsMessage({ type: "error", text: t.report.gpsError });
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 12000,
        maximumAge: 0,
      }
    );
  };

  const handleAnalyzeWithGemma = async () => {
    if (photos.length === 0) {
      setFormError(t.report.requiredPhotosError);
      return;
    }

    setAnalyzing(true);
    setFormError(null);
    setAiStatus({ kind: "idle" });

    try {
      const formData = new FormData();
      photos.forEach((p) => formData.append("photos", p.file));
      formData.append("language", language);
      if (gps) {
        formData.append("latitude", String(gps.latitude));
        formData.append("longitude", String(gps.longitude));
      }
      if (addressHint.trim()) {
        formData.append("addressHint", addressHint.trim());
      }

      const res = await fetch("/api/analyze-damage", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        configured?: boolean;
        error?: string;
        result?: {
          title: string;
          description: string;
          category: DamageCategory;
          severity: SeverityLevel;
          observations: string[];
          model: string;
        };
      };

      if (data.configured === false) {
        setAiStatus({
          kind: "not-configured",
          message: data.error || t.report.aiNotConfiguredBody,
        });
        return;
      }

      if (!res.ok || !data.result) {
        setAiStatus({
          kind: "error",
          message: data.error || "Unable to analyze images.",
        });
        return;
      }

      setTitle(data.result.title);
      setDescription(data.result.description);
      setCategory(data.result.category);
      setSeverity(data.result.severity);
      setAiGenerated(true);
      setAiModel(data.result.model);
      setAiStatus({
        kind: "success",
        model: data.result.model,
        observations: data.result.observations || [],
      });
    } catch {
      setAiStatus({
        kind: "error",
        message: "Network error while contacting the Gemma 4 analysis endpoint.",
      });
    } finally {
      setAnalyzing(false);
    }
  };

  const goToStep2 = () => {
    if (citizenName.trim().length < 2) {
      setFormError("Please enter your full name (minimum 2 characters).");
      return;
    }
    if (!normalizeIndianMobile(citizenPhone)) {
      setFormError(
        "Please enter a valid 10-digit Indian mobile number (optional +91 prefix)."
      );
      return;
    }
    if (photos.length === 0) {
      setFormError(t.report.requiredPhotosError);
      return;
    }
    setFormError(null);
    setStep(2);
  };

  const goToStep3 = () => {
    if (title.trim().length < 5 || description.trim().length < 15) {
      setFormError(t.report.requiredDetailsError);
      return;
    }
    setFormError(null);
    setStep(3);
  };

  const handleSubmit = async () => {
    const normalizedPhone = normalizeIndianMobile(citizenPhone);
    if (citizenName.trim().length < 2) {
      setFormError("Please enter your full name (minimum 2 characters).");
      return;
    }
    if (!normalizedPhone) {
      setFormError(
        "Please enter a valid 10-digit Indian mobile number (optional +91 prefix)."
      );
      return;
    }
    if (!confirmed) {
      setFormError(t.report.confirmRequiredError);
      return;
    }
    setSubmitting(true);
    setFormError(null);

    try {
      const formData = new FormData();
      formData.append(
        "payload",
        JSON.stringify({
          citizenName: citizenName.trim(),
          citizenPhone: normalizedPhone,
          title: title.trim(),
          description: description.trim(),
          category,
          severity,
          language,
          latitude: gps?.latitude ?? null,
          longitude: gps?.longitude ?? null,
          gpsAccuracyMeters: gps?.accuracyMeters ?? null,
          locationCapturedAt: gps?.capturedAt ?? null,
          addressHint: addressHint.trim() || null,
          aiGenerated,
          aiModel,
          citizenReviewed: true,
        })
      );
      photos.forEach((p) => formData.append("photos", p.file));

      const res = await fetch("/api/complaints", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as {
        complaint?: ComplaintRecord;
        error?: string;
      };

      if (!res.ok || !data.complaint) {
        setFormError(data.error || "Failed to submit complaint.");
        return;
      }

      setSubmittedComplaint(data.complaint);
    } catch {
      setFormError("Network error while submitting complaint.");
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    photos.forEach((p) => URL.revokeObjectURL(p.previewUrl));
    setCitizenName("");
    setCitizenPhone("");
    setPhotos([]);
    setGps(null);
    setGpsMessage(null);
    setAddressHint("");
    setTitle("");
    setDescription("");
    setCategory("pothole");
    setSeverity("medium");
    setAiGenerated(false);
    setAiModel(null);
    setAiStatus({ kind: "idle" });
    setConfirmed(false);
    setFormError(null);
    setSubmittedComplaint(null);
    setStep(1);
  };

  if (submittedComplaint) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-8 w-8" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">
            {t.report.successTitle}
          </h2>
          <p className="mt-2 max-w-md text-sm text-slate-600">
            {t.report.successSubtitle}
          </p>

          <div className="mt-6 w-full max-w-xs rounded-xl border border-blue-200 bg-blue-50 px-5 py-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-700">
              {t.report.trackingCodeLabel}
            </p>
            <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-blue-950">
              {submittedComplaint.trackingCode}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href={`/complaints/${submittedComplaint.id}`}
              className="inline-flex items-center justify-center rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              {t.report.viewComplaint}
            </Link>
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex items-center justify-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {t.report.reportAnother}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stepsMeta = [
    { num: 1 as const, label: t.report.steps.evidence },
    { num: 2 as const, label: t.report.steps.details },
    { num: 3 as const, label: t.report.steps.review },
  ];

  return (
    <div className="mx-auto max-w-3xl">
      {/* Stepper */}
      <ol className="mb-6 grid grid-cols-3 gap-2 sm:gap-3">
        {stepsMeta.map((item) => {
          const active = step === item.num;
          const done = step > item.num;
          return (
            <li
              key={item.num}
              className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold sm:text-sm ${
                active
                  ? "border-blue-600 bg-blue-700 text-white shadow-sm"
                  : done
                    ? "border-blue-200 bg-blue-50 text-blue-800"
                    : "border-slate-200 bg-white text-slate-500"
              }`}
            >
              <span
                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${
                  active
                    ? "bg-white text-blue-700"
                    : done
                      ? "bg-blue-700 text-white"
                      : "bg-slate-100 text-slate-500"
                }`}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : item.num}
              </span>
              <span className="truncate">{item.label}</span>
            </li>
          );
        })}
      </ol>

      {formError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {/* STEP 1: Citizen Details, Photos & GPS */}
      {step === 1 && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <section>
            <div className="flex items-start gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <User className="h-4 w-4" />
              </span>
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  Your Details
                </h2>
                <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                  No login or OTP required. Your mobile number is stored as unverified contact info for municipal admins only and is never shown publicly.
                </p>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="citizen-full-name"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Full Name *
                </label>
                <input
                  id="citizen-full-name"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={citizenName}
                  onChange={(e) => setCitizenName(e.target.value)}
                  placeholder="e.g., Priya Patel"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label
                  htmlFor="citizen-mobile-number"
                  className="block text-sm font-semibold text-slate-800"
                >
                  Mobile Number *
                </label>
                <input
                  id="citizen-mobile-number"
                  type="tel"
                  inputMode="tel"
                  required
                  value={citizenPhone}
                  onChange={(e) => setCitizenPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  10-digit Indian mobile number (optional +91 prefix)
                </p>
              </div>
            </div>
          </section>

          <hr className="border-slate-200" />

          <section>
            <div className="mb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {t.report.photosTitle}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600">
                {t.report.photosHelp}
              </p>
            </div>

            <MobilePhotoPicker
              photos={photos}
              onChange={setPhotos}
              maxPhotos={MAX_COMPLAINT_PHOTOS}
              error={photoError}
              onError={setPhotoError}
              altPrefix="Road damage photo"
            />
          </section>

          <hr className="border-slate-200" />

          <section>
            <h2 className="text-lg font-bold text-slate-900">
              {t.report.gpsTitle}
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">{t.report.gpsHelp}</p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <button
                type="button"
                onClick={handleCaptureGps}
                disabled={gpsLoading}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                {gpsLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LocateFixed className="h-4 w-4" />
                )}
                {gpsLoading ? t.report.capturingGps : t.report.captureGps}
              </button>

              {gps && (
                <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
                  <MapPin className="h-4 w-4 shrink-0" />
                  <span>
                    {gps.latitude.toFixed(6)}, {gps.longitude.toFixed(6)}
                    {gps.accuracyMeters != null
                      ? ` · ${t.report.gpsAccuracy} ±${gps.accuracyMeters}m`
                      : ""}
                  </span>
                </div>
              )}
            </div>

            {gpsMessage && (
              <p
                className={`mt-2.5 text-sm ${
                  gpsMessage.type === "error"
                    ? "text-amber-800"
                    : "text-emerald-700"
                }`}
              >
                {gpsMessage.text}
              </p>
            )}

            <div className="mt-4">
              <label
                htmlFor="address-hint"
                className="block text-sm font-medium text-slate-700"
              >
                {t.report.addressHintLabel}
              </label>
              <input
                id="address-hint"
                type="text"
                maxLength={240}
                value={addressHint}
                onChange={(e) => setAddressHint(e.target.value)}
                placeholder={t.report.addressHintPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </section>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={goToStep2}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              {t.report.nextToDetails}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: AI Analysis & Editable Details */}
      {step === 2 && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="inline-flex items-center gap-2 text-base font-bold text-blue-950">
                  <Sparkles className="h-5 w-5 text-blue-700" />
                  {t.report.aiBoxTitle}
                </h2>
                <p className="mt-1 text-xs text-blue-900/80 sm:text-sm">
                  {t.report.aiBoxSubtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={handleAnalyzeWithGemma}
                disabled={analyzing}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:opacity-60"
              >
                {analyzing ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Sparkles className="h-4 w-4" />
                )}
                {analyzing ? t.report.analyzing : t.report.analyzeWithAi}
              </button>
            </div>

            {aiStatus.kind === "not-configured" && (
              <div className="mt-3 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 sm:text-sm">
                <p className="font-semibold">{t.report.aiNotConfiguredTitle}</p>
                <p className="mt-1">{t.report.aiNotConfiguredBody}</p>
              </div>
            )}

            {aiStatus.kind === "error" && (
              <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800 sm:text-sm">
                <span className="font-semibold">{t.report.aiErrorPrefix}</span>{" "}
                {aiStatus.message}
              </div>
            )}

            {aiStatus.kind === "success" && (
              <div className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900 sm:text-sm">
                <p className="font-semibold">
                  {t.report.aiSuccessBadge} ({aiStatus.model})
                </p>
                {aiStatus.observations.length > 0 && (
                  <ul className="mt-1.5 list-disc pl-5 space-y-0.5">
                    {aiStatus.observations.map((obs, i) => (
                      <li key={i}>{obs}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <p className="text-xs text-slate-500">{t.report.manualModeNote}</p>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label
                htmlFor="complaint-title"
                className="block text-sm font-semibold text-slate-800"
              >
                {t.report.titleLabel} *
              </label>
              <input
                id="complaint-title"
                type="text"
                maxLength={120}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t.report.titlePlaceholder}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div>
              <label
                htmlFor="complaint-category"
                className="block text-sm font-semibold text-slate-800"
              >
                {t.report.categoryLabel}
              </label>
              <select
                id="complaint-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as DamageCategory)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {DAMAGE_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {t.categoryLabels[cat]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="complaint-severity"
                className="block text-sm font-semibold text-slate-800"
              >
                {t.report.severityLabel}
              </label>
              <select
                id="complaint-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as SeverityLevel)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              >
                {SEVERITY_LEVELS.map((sev) => (
                  <option key={sev} value={sev}>
                    {t.severityLabels[sev]}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="complaint-description"
                className="block text-sm font-semibold text-slate-800"
              >
                {t.report.descriptionLabel} *
              </label>
              <textarea
                id="complaint-description"
                rows={5}
                maxLength={2000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.report.descriptionPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
              {t.report.back}
            </button>
            <button
              type="button"
              onClick={goToStep3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              {t.report.nextToReview}
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: Review & Confirm */}
      {step === 3 && (
        <div className="space-y-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              {t.report.reviewTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              {t.report.reviewSubtitle}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-base font-bold text-slate-900">{title}</h3>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                  aiGenerated
                    ? "border-blue-200 bg-blue-50 text-blue-800"
                    : "border-slate-300 bg-white text-slate-700"
                }`}
              >
                {aiGenerated ? t.report.sourceGemma : t.report.sourceManual}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                {t.report.categoryLabel}: {t.categoryLabels[category]}
              </span>
              <span className="rounded-full border border-slate-200 bg-white px-2.5 py-1 font-medium text-slate-700">
                {t.report.severityLabel}: {t.severityLabels[severity]}
              </span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
              {description}
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-slate-800">
              {t.report.reviewPhotos} ({photos.length})
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2.5">
              {photos.map((photo, i) => (
                <img
                  key={photo.id}
                  src={photo.previewUrl}
                  alt={`Preview ${i + 1}`}
                  className="h-28 w-full rounded-lg border border-slate-200 object-cover sm:h-36"
                />
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 text-sm">
            <p className="font-semibold text-slate-800">Submitted By</p>
            <p className="mt-1 text-slate-700">
              {citizenName.trim()} ·{" "}
              <span className="font-mono">
                {normalizeIndianMobile(citizenPhone) || citizenPhone}
              </span>{" "}
              <span className="text-xs text-slate-500">(unverified — visible to admins only)</span>
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 p-3.5 text-sm">
            <p className="font-semibold text-slate-800">
              {t.report.reviewLocation}
            </p>
            <p className="mt-1 text-slate-600">
              {gps
                ? `${gps.latitude.toFixed(6)}, ${gps.longitude.toFixed(6)}${
                    gps.accuracyMeters != null
                      ? ` (±${gps.accuracyMeters}m)`
                      : ""
                  }`
                : t.report.noGpsText}
            </p>
            {addressHint.trim() && (
              <p className="mt-1 text-slate-600">{addressHint.trim()}</p>
            )}
          </div>

          <label className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={confirmed}
              onChange={(e) => setConfirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-blue-400 text-blue-700 focus:ring-blue-600"
            />
            <span className="text-sm font-medium text-blue-950">
              {t.report.confirmCheckbox}
            </span>
          </label>

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
              {t.report.back}
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              {submitting ? t.report.submitting : t.report.submitButton}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
