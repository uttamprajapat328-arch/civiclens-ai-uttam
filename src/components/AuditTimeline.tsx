"use client";

import { ArrowRight, Camera, Clock, UserCheck } from "lucide-react";
import type { StatusHistoryEntry } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";
import { StatusBadge } from "./StatusBadge";

export function AuditTimeline({ entries }: { entries: StatusHistoryEntry[] }) {
  const { t } = useLanguage();

  if (entries.length === 0) {
    return <p className="text-sm text-slate-500">{t.admin.noAuditYet}</p>;
  }

  return (
    <ol className="relative space-y-5 border-l-2 border-blue-100 pl-5">
      {entries.map((entry) => (
        <li key={entry.id} className="relative">
          <span className="absolute -left-[27px] top-1 flex h-3.5 w-3.5 items-center justify-center rounded-full border-2 border-white bg-blue-600 shadow-xs" />
          <div className="rounded-xl border border-slate-200 bg-white p-3.5">
            <div className="flex flex-wrap items-center gap-2">
              {entry.fromStatus ? (
                <>
                  <StatusBadge status={entry.fromStatus} />
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <StatusBadge status={entry.toStatus} />
                </>
              ) : (
                <StatusBadge status={entry.toStatus} />
              )}
              {entry.action && (
                <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-600">
                  {entry.action}
                </span>
              )}
            </div>
            {entry.note && (
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{entry.note}</p>
            )}
            <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <UserCheck className="h-3.5 w-3.5 text-blue-600" />
                {entry.changedBy}
                {entry.actorRole ? ` (${entry.actorRole})` : ""}
                {entry.actorId ? (
                  <span className="font-mono text-[10px] text-slate-400">
                    [{entry.actorId.slice(0, 8)}]
                  </span>
                ) : null}
              </span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {new Date(entry.createdAt).toLocaleString()}
              </span>
              {entry.photoIds.length > 0 && (
                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                  <Camera className="h-3.5 w-3.5" />
                  {entry.photoIds.length} photo ref(s)
                </span>
              )}
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
