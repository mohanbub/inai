"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { setLocale } from "@/app/actions/locale";
import { useI18n } from "@/components/i18n-provider";
import { cn } from "@/lib/utils";

export function LocaleSwitcher({ className }: { className?: string }) {
  const { locale, t } = useI18n();
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function change(next: "en" | "ta") {
    if (next === locale || pending) return;
    startTransition(async () => {
      await setLocale(next);
      router.refresh();
    });
  }

  const base =
    "inline-flex h-7 min-w-9 items-center justify-center rounded-md px-2 text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

  return (
    <div
      role="group"
      aria-label={t("nav.language")}
      className={cn(
        "inline-flex items-center rounded-lg border border-border bg-card p-0.5",
        className,
      )}
    >
      <button
        type="button"
        onClick={() => change("en")}
        aria-pressed={locale === "en"}
        disabled={pending}
        className={cn(
          base,
          locale === "en"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        EN
      </button>
      <button
        type="button"
        onClick={() => change("ta")}
        aria-pressed={locale === "ta"}
        disabled={pending}
        lang="ta"
        className={cn(
          base,
          locale === "ta"
            ? "bg-primary text-primary-foreground"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        தமிழ்
      </button>
    </div>
  );
}
