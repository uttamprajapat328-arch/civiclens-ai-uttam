"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, LogOut, Shield } from "lucide-react";
import { AdminLoginPanel } from "@/components/AdminLoginPanel";
import { useAuth } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { NotificationBell } from "@/components/NotificationBell";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { t } = useLanguage();
  const { user, loading, logout } = useAuth();

  const isAdmin = user?.role === "admin";

  return (
    <div className="flex min-h-screen flex-col bg-slate-100">
      <header className="sticky top-0 z-40 border-b border-blue-900/40 bg-blue-950 text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
          <Link href="/admin" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Shield className="h-5 w-5" />
            </span>
            <div className="leading-tight">
              <span className="block text-sm font-bold tracking-tight sm:text-base">
                {t.appName} Admin
              </span>
              <span className="hidden text-[11px] text-blue-200 sm:block">
                Municipal Review & Completion Portal
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2">
            {isAdmin && <NotificationBell variant="dark" isAdminView />}
            <LanguageSwitcher variant="dark" />
            {user && (
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 rounded-lg border border-blue-700 bg-blue-900/70 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800"
                title={`Signed in as ${user.displayName} (${user.role})`}
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            )}
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-700 bg-blue-900/70 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-800 sm:text-sm"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.nav.backToCitizen}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {loading ? (
          <div className="flex justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-blue-800" />
          </div>
        ) : !isAdmin ? (
          <div className="py-8">
            <AdminLoginPanel />
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
}
