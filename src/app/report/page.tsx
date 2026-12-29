"use client";

import { useLanguage } from "@/components/LanguageProvider";
import { ReportWizard } from "@/components/ReportWizard";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function ReportPage() {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
        <div className="mb-8 text-center max-w-2xl mx-auto">
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            {t.report.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">
            {t.report.subtitle}
          </p>
        </div>

        <ReportWizard />
      </main>

      <SiteFooter />
    </div>
  );
}
