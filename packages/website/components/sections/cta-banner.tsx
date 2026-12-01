"use client";

import { useTranslations } from "next-intl";
import { ArrowRight, Github } from "lucide-react";
import { ChromeIcon } from "@/components/icons/ChromeIcon";
import { EdgeIcon } from "@/components/icons/EdgeIcon";
import { FirefoxIcon } from "@/components/icons/FirefoxIcon";
import { useBrowser } from "@/hooks/useBrowser";
import { STORE_URLS } from "./hero";

export function CtaBanner() {
  const t = useTranslations("cta");
  const tHero = useTranslations("hero");
  const browser = useBrowser();

  const ctaConfig =
    browser === "edge"
      ? {
          href: STORE_URLS.edge,
          label: tHero("downloadEdge"),
          icon: <EdgeIcon size={18} className="h-[18px] w-[18px]" />,
        }
      : browser === "firefox"
      ? {
          href: STORE_URLS.firefox,
          label: tHero("downloadFirefox"),
          icon: <FirefoxIcon size={18} className="h-[18px] w-[18px]" />,
        }
      : {
          href: STORE_URLS.chrome,
          label: tHero("downloadChrome"),
          icon: <ChromeIcon size={18} className="h-[18px] w-[18px]" />,
        };

  return (
    <section className="pb-20 sm:pb-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="relative overflow-hidden rounded-3xl border border-border-strong/80 bg-[#0c0c10] px-6 py-14 text-center text-zinc-100 shadow-2xl sm:px-12 sm:py-20">
          {/* Blueprint Grid inside CTA */}
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)",
              backgroundSize: "36px 36px",
            }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute left-1/2 top-0 h-56 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-r from-inspect/30 via-grid-violet/25 to-redline/30 blur-3xl"
            aria-hidden="true"
          />

          {/* Precision Corner Brackets (Echoing Gripper Logo) */}
          <span className="pointer-events-none absolute left-5 top-5 h-4 w-4 border-l-2 border-t-2 border-white/25" />
          <span className="pointer-events-none absolute right-5 top-5 h-4 w-4 border-r-2 border-t-2 border-white/25" />
          <span className="pointer-events-none absolute bottom-5 left-5 h-4 w-4 border-b-2 border-l-2 border-white/25" />
          <span className="pointer-events-none absolute bottom-5 right-5 h-4 w-4 border-b-2 border-r-2 border-white/25" />

          <div className="relative mx-auto max-w-2xl">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl md:text-5xl">
              {t("title")}
            </h2>
            <p className="mt-4 text-base text-zinc-400 sm:text-lg">
              {t("subtitle")}
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a
                href={ctaConfig.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-xl bg-white px-6 text-sm font-semibold text-zinc-950 shadow-lg transition-opacity duration-200 hover:opacity-92"
              >
                {ctaConfig.icon}
                <span>{ctaConfig.label}</span>
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </a>
              <a
                href="https://github.com/isboyjc/gripper"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl border border-white/15 bg-white/[0.05] px-5 text-sm font-semibold text-white transition-colors duration-200 hover:bg-white/10"
              >
                <Github className="h-4 w-4" />
                <span>{t("secondary")}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
