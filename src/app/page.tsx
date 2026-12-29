"use client";

import Link from "next/link";
import {
  ArrowRight,
  Camera,
  ClipboardCheck,
  MapPin,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";

export default function HomePage() {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader />

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-blue-950 via-blue-800 to-blue-700 text-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-blue-400/40 bg-blue-900/50 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-100">
                <ShieldCheck className="h-3.5 w-3.5" />
                {t.hero.badge}
              </span>
              <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
                {t.hero.title}
              </h1>
              <p className="mt-4 max-w-2xl text-base leading-relaxed text-blue-100 sm:text-lg">
                {t.hero.subtitle}
              </p>

              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/report"
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-6 py-3.5 text-sm font-bold text-blue-900 shadow-sm transition hover:bg-blue-50"
                >
                  <Camera className="h-4 w-4" />
                  {t.hero.primaryCta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/complaints"
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-blue-300/60 bg-blue-900/30 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-blue-900/60"
                >
                  {t.hero.secondaryCta}
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Key Pillars */}
        <section className="mx-auto max-w-6xl px-4 -mt-8 sm:px-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">
                {t.hero.trustPoints.aiTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {t.hero.trustPoints.aiDesc}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <MapPin className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">
                {t.hero.trustPoints.geoTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {t.hero.trustPoints.geoDesc}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <ClipboardCheck className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-bold text-slate-900">
                {t.hero.trustPoints.auditTitle}
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                {t.hero.trustPoints.auditDesc}
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {t.howItWorks.title}
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              {t.howItWorks.subtitle}
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {t.howItWorks.steps.map((step, index) => (
              <div
                key={index}
                className="rounded-2xl border border-slate-200 bg-white p-5"
              >
                <div className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white">
                  0{index + 1}
                </div>
                <h3 className="mt-3 text-sm font-bold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                  {step.desc}
                </p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
