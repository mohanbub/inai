"use client";

import { Globe } from "lucide-react";
import { useI18n } from "@/i18n/provider";
import { languageLabel, locales } from "@/i18n/config";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, setLocale, pending } = useI18n();
  return (
    <div
      className={cn("inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1", className)}
      aria-label="Language"
    >
      <Globe className="ml-1.5 h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
      {locales.map((lang) => (
        <button
          key={lang}
          type="button"
          disabled={pending}
          onClick={() => setLocale(lang)}
          aria-pressed={locale === lang}
          className={cn(
            "rounded-full px-2.5 py-1 text-xs font-semibold transition-colors",
            locale === lang ? "bg-navy-900 text-white" : "text-slate-600 hover:bg-slate-100",
          )}
        >
          {lang.toUpperCase()} <span className="hidden sm:inline">· {languageLabel(lang)}</span>
        </button>
      ))}
    </div>
  );
}
