"use client";

import { useState } from "react";
import { Loader2, Lock, Shield } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { useLanguage } from "./LanguageProvider";

export function AdminLoginPanel({ onSuccess }: { onSuccess?: () => void }) {
  const { t } = useLanguage();
  const { user, refreshUser, logout } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || t.auth.adminLoginError);
        return;
      }

      const verifiedUser = await refreshUser();
      if (!verifiedUser || verifiedUser.role !== "admin") {
        setError(
          "Sign-in succeeded, but the browser session cookie was not preserved. Ensure cookies are enabled and refresh the page."
        );
        return;
      }
      onSuccess?.();
    } catch {
      setError(t.auth.networkError);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-7">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-950 text-white">
          <Shield className="h-5 w-5" />
        </span>
        <div>
          <h1 className="text-lg font-bold text-slate-900">
            {t.auth.adminTitle}
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
            {t.auth.adminSubtitle}
          </p>
        </div>
      </div>

      {user && user.role !== "admin" && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <p className="font-semibold">{t.auth.adminAccessDenied}</p>
          <button
            type="button"
            onClick={logout}
            className="mt-2 font-semibold text-rose-900 underline"
          >
            {t.auth.signOutCurrent}
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
        <div>
          <label
            htmlFor="admin-email"
            className="block text-xs font-semibold text-slate-700"
          >
            {t.auth.emailLabel}
          </label>
          <input
            id="admin-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@municipality.gov"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        <div>
          <label
            htmlFor="admin-password"
            className="block text-xs font-semibold text-slate-700"
          >
            {t.auth.passwordLabel}
          </label>
          <input
            id="admin-password"
            type="password"
            required
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-700 focus:ring-2 focus:ring-blue-100"
          />
        </div>

        {error && (
          <p className="text-xs font-medium text-rose-700" role="alert">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-950 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-900 disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Lock className="h-4 w-4" />
          )}
          {t.auth.adminSignInBtn}
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] text-slate-500">
        {t.auth.adminNoSignupNote}
      </p>
    </div>
  );
}
