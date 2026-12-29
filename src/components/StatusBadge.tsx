"use client";

import { SEVERITY_BADGE_CLASSES, STATUS_BADGE_CLASSES } from "@/lib/status";
import type { ComplaintStatus, SeverityLevel } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

export function StatusBadge({ status }: { status: ComplaintStatus }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${STATUS_BADGE_CLASSES[status]}`}
    >
      {t.statusLabels[status]}
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: SeverityLevel }) {
  const { t } = useLanguage();
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${SEVERITY_BADGE_CLASSES[severity]}`}
    >
      {t.severityLabels[severity]}
    </span>
  );
}
