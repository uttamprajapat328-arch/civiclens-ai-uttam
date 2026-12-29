"use client";

import Link from "next/link";
import { useLanguage } from "./LanguageProvider";

export function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div>
          <p className="font-semibold text-slate-700">
            {t.appName} — {t.tagline}
          </p>
          <p className="mt-1">{t.admin.noOtpDisclaimer}</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/report" className="hover:text-blue-700">
            {t.nav.report}
          </Link>
          <Link href="/complaints" className="hover:text-blue-700">
            {t.nav.track}
          </Link>
          <Link href="/admin" className="hover:text-blue-700">
            {t.nav.admin}
          </Link>
        </div>
      </div>
    </footer>
  );
}
