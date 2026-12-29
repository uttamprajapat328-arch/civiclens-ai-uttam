import type { ComplaintStatus } from "./types";

/**
 * Allowed lifecycle transitions performed by an ADMIN.
 * CRITICAL ACCOUNTABILITY RULES:
 * - Admin CANNOT directly transition to "resolved".
 * - Admin CANNOT reject, override, or close a "reopened" complaint.
 * - Admin CANNOT reject or override an "awaiting_citizen_verification" complaint.
 * - Admin uses "Mark Work Completed" to move to "awaiting_citizen_verification".
 */
export const ADMIN_ALLOWED_TRANSITIONS: Record<ComplaintStatus, ComplaintStatus[]> = {
  Submitted: ["Under Review", "Rejected"],
  "Under Review": ["Assigned", "Rejected"],
  Assigned: ["In Progress", "Rejected"],
  "In Progress": ["awaiting_citizen_verification", "Rejected"],
  awaiting_citizen_verification: [], // must wait for original citizen
  reopened: ["In Progress", "awaiting_citizen_verification"], // cannot reject or resolve!
  resolved: [],
  Rejected: [],
};

/**
 * Allowed lifecycle transitions performed by the ORIGINAL CITIZEN creator ONLY
 * when a complaint is in "awaiting_citizen_verification".
 */
export const CITIZEN_VERIFICATION_TRANSITIONS: ReadonlySet<ComplaintStatus> = new Set([
  "resolved",
  "reopened",
]);

export function canAdminTransitionStatus(
  from: ComplaintStatus,
  to: ComplaintStatus
): boolean {
  if (to === "resolved" || to === "reopened") {
    return false;
  }
  return ADMIN_ALLOWED_TRANSITIONS[from].includes(to);
}

export function canAdminMarkWorkCompleted(from: ComplaintStatus): boolean {
  return from === "In Progress" || from === "reopened";
}

export function canCitizenVerify(from: ComplaintStatus): boolean {
  return from === "awaiting_citizen_verification";
}

export const STATUS_BADGE_CLASSES: Record<ComplaintStatus, string> = {
  Submitted: "bg-sky-50 text-sky-700 border-sky-200",
  "Under Review": "bg-indigo-50 text-indigo-700 border-indigo-200",
  Assigned: "bg-blue-50 text-blue-700 border-blue-200",
  "In Progress": "bg-amber-50 text-amber-800 border-amber-200",
  awaiting_citizen_verification: "bg-violet-50 text-violet-700 border-violet-200",
  reopened: "bg-orange-50 text-orange-800 border-orange-300",
  resolved: "bg-emerald-50 text-emerald-700 border-emerald-200",
  Rejected: "bg-rose-50 text-rose-700 border-rose-200",
};

export const SEVERITY_BADGE_CLASSES: Record<string, string> = {
  low: "bg-slate-100 text-slate-700 border-slate-200",
  medium: "bg-blue-50 text-blue-700 border-blue-200",
  high: "bg-amber-50 text-amber-800 border-amber-200",
  critical: "bg-rose-50 text-rose-700 border-rose-200",
};
