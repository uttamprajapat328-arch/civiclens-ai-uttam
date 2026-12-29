"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  Database,
  Inbox,
  Loader2,
  RotateCcw,
  Search,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SeverityBadge, StatusBadge } from "@/components/StatusBadge";
import {
  COMPLAINT_STATUSES,
  type BackendHealthStatus,
  type ComplaintRecord,
} from "@/lib/types";

export default function AdminDashboardPage() {
  const { t } = useLanguage();
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [health, setHealth] = useState<BackendHealthStatus | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/health");
        if (res.ok && active) {
          setHealth((await res.json()) as BackendHealthStatus);
        }
      } catch {
        // Ignore health check failure in banner.
      }
    })();
    return () => {
      active = false;
    };
  }, []);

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
          error?: string;
        };
        if (!res.ok) {
          setError(data.error || "Unable to load complaints.");
          return;
        }
        setComplaints(data.complaints ?? []);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Network error while loading complaints.");
        }
      } finally {
        setLoading(false);
      }
    }, 150);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [statusFilter, query]);

  const stats = useMemo(() => {
    const total = complaints.length;
    const awaiting = complaints.filter(
      (c) => c.status === "awaiting_citizen_verification"
    ).length;
    const reopened = complaints.filter((c) => c.status === "reopened").length;
    const resolved = complaints.filter((c) => c.status === "resolved").length;
    const rejected = complaints.filter((c) => c.status === "Rejected").length;
    const open = total - awaiting - reopened - resolved - rejected;
    return { total, open, awaiting, reopened, resolved, rejected };
  }, [complaints]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.admin.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Review citizen complaints and mark completed work for citizen verification. Only the original citizen can close a complaint as resolved.
          </p>
        </div>

        {health && (
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${
                health.gemma4.configured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              {health.gemma4.configured
                ? `${t.admin.gemmaConfigured} (${health.gemma4.model})`
                : t.admin.gemmaNotConfigured}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 ${
                health.supabase.configured
                  ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border-amber-200 bg-amber-50 text-amber-800"
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              {health.supabase.configured
                ? t.admin.supabaseConnected
                : t.admin.localPreviewActive}
            </span>
          </div>
        )}
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: t.admin.stats.total, value: stats.total, color: "text-slate-900" },
          { label: t.admin.stats.open, value: stats.open, color: "text-blue-700" },
          { label: "Awaiting Citizen", value: stats.awaiting, color: "text-violet-700" },
          { label: "Reopened", value: stats.reopened, color: "text-orange-700" },
          { label: t.admin.stats.resolved, value: stats.resolved, color: "text-emerald-700" },
          { label: t.admin.stats.rejected, value: stats.rejected, color: "text-rose-700" },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <p className="text-xs font-medium text-slate-500">{card.label}</p>
            <p className={`mt-1 text-2xl font-extrabold ${card.color}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:flex-row">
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
          className="rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100 sm:w-64"
          aria-label="Filter complaints by status"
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
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        {loading ? (
          <div className="flex justify-center py-14">
            <Loader2 className="h-7 w-7 animate-spin text-blue-700" />
          </div>
        ) : complaints.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <Inbox className="mx-auto h-10 w-10 text-blue-300" />
            <h2 className="mt-3 text-base font-bold text-slate-900">
              {t.admin.emptyTitle}
            </h2>
            <p className="mt-1 text-sm text-slate-600">{t.admin.emptyDesc}</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">{t.admin.tableHeaders.complaint}</th>
                  <th className="px-4 py-3">Citizen Contact</th>
                  <th className="px-4 py-3">{t.admin.tableHeaders.category}</th>
                  <th className="px-4 py-3">{t.admin.tableHeaders.severity}</th>
                  <th className="px-4 py-3">{t.admin.tableHeaders.status}</th>
                  <th className="px-4 py-3">Reopens</th>
                  <th className="px-4 py-3">{t.admin.tableHeaders.updated}</th>
                  <th className="px-4 py-3 text-right">
                    {t.admin.tableHeaders.action}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {complaints.map((item) => (
                  <tr key={item.id} className="hover:bg-blue-50/30">
                    <td className="px-4 py-3.5">
                      <span className="block font-mono text-xs font-semibold text-blue-700">
                        {item.trackingCode}
                      </span>
                      <span className="mt-0.5 block font-semibold text-slate-900">
                        {item.title}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs">
                      <span className="block font-semibold text-slate-800">
                        {item.citizenName || "—"}
                      </span>
                      <span className="mt-0.5 block font-mono text-slate-600">
                        {item.citizenPhone || "—"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {t.categoryLabels[item.category]}
                    </td>
                    <td className="px-4 py-3.5">
                      <SeverityBadge severity={item.severity} />
                    </td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={item.status} />
                    </td>
                    <td className="px-4 py-3.5">
                      {item.reopenCount > 0 ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-0.5 text-xs font-semibold text-orange-800">
                          <RotateCcw className="h-3 w-3" />
                          {item.reopenCount}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">0</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500 whitespace-nowrap">
                      {new Date(item.updatedAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Link
                        href={`/admin/complaints/${item.id}`}
                        className="inline-flex items-center rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-800"
                      >
                        {t.admin.reviewAction}
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <p className="text-xs text-slate-500">{t.admin.noOtpDisclaimer}</p>
    </div>
  );
}
