"use client";

import { Globe } from "lucide-react";
import { LANGUAGE_LABELS } from "@/lib/i18n";
import { SUPPORTED_LANGUAGES, type Language } from "@/lib/types";
import { useLanguage } from "./LanguageProvider";

export function LanguageSwitcher({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) {
  const { language, setLanguage } = useLanguage();

  const wrapperClass =
    variant === "dark"
      ? "inline-flex items-center gap-1.5 rounded-lg border border-blue-700 bg-blue-900/60 px-2.5 py-1.5 text-sm text-white"
      : "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-700 shadow-xs";

  const selectClass =
    variant === "dark"
      ? "bg-transparent text-sm font-medium text-white outline-none cursor-pointer"
      : "bg-transparent text-sm font-medium text-slate-800 outline-none cursor-pointer";

  const optionClass = "text-slate-900 bg-white";

  return (
    <label className={wrapperClass} aria-label="Language">
      <Globe className={variant === "dark" ? "h-4 w-4 text-blue-200" : "h-4 w-4 text-blue-600"} />
      <select
        value={language}
        onChange={(e) => setLanguage(e.target.value as Language)}
        className={selectClass}
        aria-label="Select Language"
      >
        {SUPPORTED_LANGUAGES.map((lang) => (
          <option key={lang} value={lang} className={optionClass}>
            {LANGUAGE_LABELS[lang].native}
          </option>
        ))}
      </select>
    </label>
  );
}
