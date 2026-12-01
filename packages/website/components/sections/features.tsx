"use client";

import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import {
  Sparkles,
  SwatchBook,
  Blend,
  Ruler,
  Accessibility,
  Camera,
  Pipette,
  Grid3x3,
  Download,
  Search,
  Zap,
  Layers,
  Moon,
  Languages,
  Code2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

export function Features() {
  const t = useTranslations("features");

  const secondaryFeatures = [
    {
      key: "colorPicker",
      icon: Pipette,
      shortcut: "I",
      accent: "text-margin-amber bg-margin-amber/10 border-margin-amber/25",
    },
    {
      key: "layoutXray",
      icon: Grid3x3,
      shortcut: "G / A",
      accent: "text-inspect bg-inspect/10 border-inspect/25",
    },
    {
      key: "assetsFonts",
      icon: Download,
      shortcut: "ZIP",
      accent: "text-emerald bg-emerald/10 border-emerald/25",
    },
    {
      key: "searchLiveEdit",
      icon: Search,
      shortcut: "F",
      accent: "text-redline bg-redline/10 border-redline/25",
    },
  ] as const;

  const engineeringHighlights = [
    { key: "zeroFootprint", icon: Zap },
    { key: "shadowDom", icon: Layers },
    { key: "themes", icon: Moon },
    { key: "i18n", icon: Languages },
  ] as const;

  return (
    <section id="features" className="scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        {/* Section Header */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mx-auto mb-14 max-w-2xl text-center"
        >
          <div className="mb-3 inline-flex items-center font-mono text-xs font-semibold uppercase tracking-widest text-inspect">
            {t("eyebrow")}
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            {t("subtitle")}
          </p>
        </motion.div>

        {/* Primary v2.0 Bento Grid */}
        <div className="grid gap-4 md:grid-cols-6">
          {/* Card 1: Copy for AI + Framework Source Locator (Large 4-col) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors duration-200 hover:border-border-strong md:col-span-4"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-foreground/15 bg-foreground/5 text-foreground">
                  <Sparkles className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {t("aiContext.tag")} · Shift+A
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {t("aiContext.title")}
              </h3>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">
                {t("aiContext.description")}
              </p>
            </div>

            {/* Mini Visual: Framework Component + 3-Tab Prompt Card */}
            <div className="mt-6 rounded-xl border border-border/80 bg-surface-subtle/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald/30 bg-emerald/10 px-2 py-0.5 font-mono text-[11px] font-semibold text-emerald">
                  <Code2 className="h-3.5 w-3.5" />
                  <span>&lt;PricingCard /&gt; · src/components/Pricing.tsx:84</span>
                </span>
                <span className="rounded-md bg-inspect/12 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-inspect">
                  14.6:1 AAA
                </span>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-0.5 rounded-lg border border-border bg-surface p-0.5 font-mono text-[11px]">
                  <span className="rounded-md bg-primary px-2.5 py-1 font-semibold text-primary-foreground">
                    Rebuild
                  </span>
                  <span className="px-2.5 py-1 text-muted-foreground">Fix</span>
                  <span className="px-2.5 py-1 text-muted-foreground">Spec</span>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 font-mono text-[11px] font-semibold text-primary-foreground">
                  <Sparkles className="h-3 w-3" />
                  <span>Copy Prompt</span>
                </span>
                <span className="ml-auto font-mono text-[10.5px] text-muted-foreground">
                  React · Vue · Svelte · Astro
                </span>
              </div>
            </div>
          </motion.div>

          {/* Card 2: Full-Page Design System & Lint (2-col) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.05 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors duration-200 hover:border-border-strong md:col-span-2"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-inspect/25 bg-inspect/10 text-inspect">
                  <SwatchBook className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {t("designSystem.tag")}
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {t("designSystem.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("designSystem.description")}
              </p>
            </div>

            {/* Mini Visual: Score + 4 Export Formats */}
            <div className="mt-6 space-y-2.5 rounded-xl border border-border/80 bg-surface-subtle/60 p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="h-5 w-5 rounded bg-[#18181B] ring-1 ring-border" />
                  <span className="h-5 w-5 rounded bg-[#3B82F6] ring-1 ring-border" />
                  <span className="h-5 w-5 rounded bg-[#10B981] ring-1 ring-border" />
                  <span className="h-5 w-5 rounded bg-[#F59E0B] ring-1 ring-border" />
                </div>
                <span className="rounded-md border border-emerald/30 bg-emerald/12 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald">
                  94 / 100
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-[10px]">
                <span className="rounded-md bg-primary px-2 py-1 text-center font-semibold text-primary-foreground">
                  Tailwind v4
                </span>
                <span className="rounded-md border border-border bg-surface px-2 py-1 text-center text-foreground">
                  CSS Vars
                </span>
                <span className="rounded-md border border-border bg-surface px-2 py-1 text-center text-foreground">
                  W3C JSON
                </span>
                <span className="rounded-md border border-border bg-surface px-2 py-1 text-center text-foreground">
                  DESIGN.md
                </span>
              </div>
            </div>
          </motion.div>

          {/* Card 3: Figma Design Overlay (3-col) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors duration-200 hover:border-border-strong md:col-span-3"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-inspect/25 bg-inspect/10 text-inspect">
                  <Blend className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {t("designOverlay.tag")} · Shift+D
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {t("designOverlay.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("designOverlay.description")}
              </p>
            </div>

            {/* Mini Visual: Split Wipe & Responsive Width Indicator */}
            <div className="mt-6 space-y-2.5 rounded-xl border border-border/80 bg-surface-subtle/60 p-3.5">
              <div className="relative flex h-12 items-center overflow-hidden rounded-lg border border-border bg-surface">
                <div className="flex h-full w-1/2 items-center justify-center bg-inspect/12 font-mono text-[10.5px] font-semibold text-inspect">
                  Figma Mockup
                </div>
                <div className="flex h-full w-1/2 items-center justify-center font-mono text-[10.5px] text-muted-foreground">
                  Live DOM
                </div>
                <div className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-inspect" />
                <div className="absolute left-1/2 top-1/2 flex h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-inspect bg-surface font-mono text-[9px] font-bold text-inspect shadow-xs">
                  ↔
                </div>
              </div>
              <div className="flex items-center justify-between font-mono text-[10.5px] text-muted-foreground">
                <span>Normal · Diff · Split</span>
                <span className="font-semibold text-emerald">1440px ✓ 1:1</span>
              </div>
            </div>
          </motion.div>

          {/* Card 4: Redlines, Open Shadow DOM & Pixel Rulers (3-col) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.1 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors duration-200 hover:border-border-strong md:col-span-3"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-redline/25 bg-redline/10 text-redline">
                  <Ruler className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {t("inspectorRulers.tag")} · V / Shift+M
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {t("inspectorRulers.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("inspectorRulers.description")}
              </p>
            </div>

            {/* Mini Visual: Redline + Ruler Guides */}
            <div className="bg-dot-matrix relative mt-6 overflow-hidden rounded-xl border border-border/80 bg-surface-subtle/60 p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="bg-redline-hatch relative rounded-md border border-redline px-3 py-2">
                  <span className="absolute -top-3.5 left-0 bg-redline px-1 font-mono text-[8.5px] font-semibold text-white">
                    h1.title
                  </span>
                  <div className="h-2 w-20 rounded-xs bg-foreground/80" />
                </div>

                <div className="relative flex min-w-[54px] flex-1 items-center">
                  <div className="h-2 w-px bg-redline" />
                  <div className="h-px flex-1 bg-redline" />
                  <span className="mx-1 rounded-xs bg-redline px-1.5 py-0.5 font-mono text-[9.5px] font-bold text-white">
                    24px
                  </span>
                  <div className="h-px flex-1 bg-redline" />
                  <div className="h-2 w-px bg-redline" />
                </div>

                <div className="relative rounded-md border border-inspect bg-inspect/10 px-3 py-2">
                  <span className="absolute -top-3.5 left-0 bg-inspect px-1 font-mono text-[8.5px] font-semibold text-white">
                    #shadow · btn
                  </span>
                  <div className="h-2 w-16 rounded-xs bg-inspect/80" />
                </div>
              </div>
              <div className="mt-3 flex items-center justify-between font-mono text-[10px] text-muted-foreground">
                <span>Alt + Scroll Breadcrumbs</span>
                <span className="text-inspect">↔ 320px · 8px Snap</span>
              </div>
            </div>
          </motion.div>

          {/* Card 5: One-Click Accessibility Audit (3-col) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.12 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors duration-200 hover:border-border-strong md:col-span-3"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-emerald/25 bg-emerald/10 text-emerald">
                  <Accessibility className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {t("a11yAudit.tag")}
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {t("a11yAudit.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("a11yAudit.description")}
              </p>
            </div>

            <div className="mt-6 space-y-2 rounded-xl border border-border/80 bg-surface-subtle/60 p-3.5 font-mono text-[11px]">
              <div className="flex items-center justify-between rounded-lg border border-border bg-surface px-2.5 py-1.5">
                <span className="inline-flex items-center gap-1.5 text-foreground">
                  <AlertCircle className="h-3.5 w-3.5 text-redline" />
                  <span>#1 WCAG 1.4.3 · 3.1:1</span>
                </span>
                <span className="rounded bg-primary px-2 py-0.5 text-[10px] font-semibold text-primary-foreground">
                  AI Fix
                </span>
              </div>
              <div className="flex items-center justify-between px-1 text-[10.5px] text-muted-foreground">
                <span className="inline-flex items-center gap-1 text-emerald">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>8 Automated Checks</span>
                </span>
                <span>#1 #2 Page Pins</span>
              </div>
            </div>
          </motion.div>

          {/* Card 6: Element, Region & Full-Page Capture (3-col) */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.14 }}
            className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border bg-surface p-6 transition-colors duration-200 hover:border-border-strong md:col-span-3"
          >
            <div>
              <div className="mb-4 flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-foreground/15 bg-foreground/5 text-foreground">
                  <Camera className="h-5 w-5" />
                </div>
                <span className="rounded-full border border-border bg-surface-subtle px-2.5 py-0.5 font-mono text-[11px] font-medium text-muted-foreground">
                  {t("captureSuite.tag")} · C / Shift+S
                </span>
              </div>
              <h3 className="text-lg font-bold tracking-tight text-foreground">
                {t("captureSuite.title")}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                {t("captureSuite.description")}
              </p>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/80 bg-surface-subtle/60 px-4 py-3 font-mono text-[11px]">
              <div className="flex flex-wrap items-center gap-2 text-foreground">
                <span className="h-2 w-2 rounded-full bg-emerald" />
                <span>Element</span>
                <span className="text-border-strong">·</span>
                <span>Region</span>
                <span className="text-border-strong">·</span>
                <span>Full-Page Dedupe</span>
              </div>
              <span className="rounded border border-border bg-surface px-2 py-0.5 text-[10px] text-muted-foreground">
                PNG @2x
              </span>
            </div>
          </motion.div>
        </div>

        {/* Secondary Feature Row (4 compact cards) */}
        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {secondaryFeatures.map(({ key, icon: Icon, shortcut, accent }) => (
            <motion.div
              key={key}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border border-border bg-surface p-5 transition-colors duration-200 hover:border-border-strong"
            >
              <div className="mb-3 flex items-center justify-between">
                <div
                  className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border ${accent}`}
                >
                  <Icon className="h-4 w-4" />
                </div>
                <kbd className="rounded-md border border-border bg-surface-subtle px-2 py-0.5 font-mono text-[11px] font-semibold text-muted-foreground">
                  {shortcut}
                </kbd>
              </div>
              <h3 className="text-sm font-semibold text-foreground">
                {t(`${key}.title`)}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                {t(`${key}.description`)}
              </p>
            </motion.div>
          ))}
        </div>

        {/* Engineering Quality Strip */}
        <div className="mt-6 grid gap-3 rounded-2xl border border-border/70 bg-surface-subtle/40 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {engineeringHighlights.map(({ key, icon: Icon }) => (
            <div key={key} className="flex items-start gap-3 p-2">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-foreground">
                <Icon className="h-4 w-4" />
              </div>
              <div>
                <h4 className="text-xs font-semibold text-foreground">
                  {t(`highlights.${key}.title`)}
                </h4>
                <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                  {t(`highlights.${key}.description`)}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
