"use client";

import { usePathname, useRouter } from "@/i18n/routing";
import { useParams } from "next/navigation";
import { Languages } from "lucide-react";

export function LanguageToggle() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams();

  const currentLocale = params.locale as string;

  const toggleLanguage = () => {
    const newLocale = currentLocale === "en" ? "zh" : "en";
    router.replace(pathname, { locale: newLocale });
  };

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-border/70 bg-surface/70 px-2.5 text-xs font-medium text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:bg-accent hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inspect/50"
      aria-label="Toggle language"
    >
      <Languages className="h-3.5 w-3.5" />
      <span>{currentLocale === "en" ? "中文" : "EN"}</span>
    </button>
  );
}
