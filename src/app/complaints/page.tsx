"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, FileSearch, Loader2, MapPin, Search } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { SeverityBadge, StatusBadge } from "@/components/StatusBadge";
import { COMPLAINT_STATUSES, type ComplaintRecord } from "@/lib/types";

export default function ComplaintsPage() {
  const { t } = useLanguage();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [storageMode, setStorageMode] = useState<"supabase" | "local-preview" | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (statusFilter !== "all") params.set("status", statusFilter);
        if (query.trim()) params.set("q", query.trim());

        const res = await fetch(`/api/complaints?${params.toString()}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as {
          complaints?: ComplaintRecord[];
          storageMode?: "supabase" | "local-preview";
          error?: string;
        };
        if (!res.ok) {
          setError(data.error || "Unable to load complaints.");
          return;
        }
        setComplaints(data.complaints ?? []);
        setStorageMode(data.storageMode ?? null);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Network error while loading complaints.");
        }
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [statusFilter, query]);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
              {t.complaints.title}
            </h1>
            <p className="mt-1 text-sm text-slate-600">{t.complaints.subtitle}</p>
          </div>
          {storageMode === "local-preview" && (
            <span className="inline-flex w-fit items-center rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800">
              {t.admin.localPreviewActive}
            </span>
          )}
        </div>

        {/* Filters */}
        <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.complaints.searchPlaceholder}
              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:w-56"
            aria-label="Filter by status"
          >
            <option value="all">{t.complaints.allStatuses}</option>
            {COMPLAINT_STATUSES.map((status) => (
              <option key={status} value={status}>
                {t.statusLabels[status]}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {error}
          </div>
        )}

        {loading ? (
          <div className="mt-12 flex justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-blue-700" />
          </div>
        ) : complaints.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
            <FileSearch className="mx-auto h-10 w-10 text-blue-300" />
            <h2 className="mt-3 text-lg font-bold text-slate-900">
              {t.complaints.emptyTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.complaints.emptyDesc}</p>
            <Link
              href="/report"
              className="mt-5 inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
            >
              {t.complaints.reportNow}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            {complaints.map((item) => (
              <Link
                key={item.id}
                href={`/complaints/${item.id}`}
                className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-blue-300 hover:shadow-sm"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-blue-700">
                      {item.trackingCode}
                    </span>
                    <StatusBadge status={item.status} />
                  </div>
                  <h2 className="mt-2.5 text-base font-bold text-slate-900 group-hover:text-blue-800">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                    {item.description}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-2">
                    <SeverityBadge severity={item.severity} />
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium text-slate-700">
                      {t.categoryLabels[item.category]}
                    </span>
                  </div>
                  {item.latitude != null && item.longitude != null && (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <MapPin className="h-3.5 w-3.5 text-blue-600" />
                      GPS
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
