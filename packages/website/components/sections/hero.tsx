"use client";

import { useTranslations } from "next-intl";
import { Github, ArrowRight, ShieldCheck, Layers, Zap, Code2 } from "lucide-react";
import { motion } from "framer-motion";
import { EdgeIcon } from "@/components/icons/EdgeIcon";
import { ChromeIcon } from "@/components/icons/ChromeIcon";
import { FirefoxIcon } from "@/components/icons/FirefoxIcon";
import { useBrowser } from "@/hooks/useBrowser";
import { InteractivePlayground } from "./interactive-playground";

export const STORE_URLS = {
  chrome:
    "https://chromewebstore.google.com/detail/gripper-devtools-for-desi/agdhjedbmiogeekikhifhahgelhahbhb",
  edge: "https://microsoftedge.microsoft.com/addons/detail/gripper-devtools-for-de/pannoklocjjbimmifjanjchpbfonbkhn",
  firefox:
    "https://addons.mozilla.org/en-US/firefox/addon/gripper-devtools-for-designers",
} as const;

type BrowserButton = {
  id: "chrome" | "edge" | "firefox";
  href: string;
  label: string;
  shortName: string;
  icon: React.ReactNode;
};

export function Hero() {
  const t = useTranslations("hero");
  const browser = useBrowser();

  const browserButtons: BrowserButton[] = [
    {
      id: "chrome",
      href: STORE_URLS.chrome,
      label: t("downloadChrome"),
      shortName: "Chrome",
      icon: <ChromeIcon size={18} className="h-[18px] w-[18px]" />,
    },
    {
      id: "edge",
      href: STORE_URLS.edge,
      label: t("downloadEdge"),
      shortName: "Edge",
      icon: <EdgeIcon size={18} className="h-[18px] w-[18px]" />,
    },
    {
      id: "firefox",
      href: STORE_URLS.firefox,
      label: t("downloadFirefox"),
      shortName: "Firefox",
      icon: <FirefoxIcon size={18} className="h-[18px] w-[18px]" />,
    },
  ];

  const sortedButtons = [...browserButtons].sort((a, b) => {
    const currentBrowser = browser === "other" ? "chrome" : browser;
    if (a.id === currentBrowser) return -1;
    if (b.id === currentBrowser) return 1;
    const order: Record<string, number> = { chrome: 0, edge: 1, firefox: 2 };
    return (order[a.id] ?? 999) - (order[b.id] ?? 999);
  });

  const primaryButton = sortedButtons[0];
  const otherButtons = sortedButtons.slice(1);

  const trustItems = [
    { icon: Zap, label: t("trust.zeroFootprint") },
    { icon: Layers, label: t("trust.shadowDom") },
    { icon: ShieldCheck, label: t("trust.local") },
    { icon: Code2, label: t("trust.openSource") },
  ];

  return (
    <section className="relative overflow-hidden pt-28 pb-20 sm:pt-36 sm:pb-28">
      {/* Precision Blueprint Grid Background with Radial Fade */}
      <div
        className="pointer-events-none absolute inset-0 bg-blueprint-grid [mask-image:radial-gradient(ellipse_75%_60%_at_50%_15%,#000_40%,transparent_100%)]"
        aria-hidden="true"
      />

      {/* Subtle Ambient Accent Glows */}
      <div
        className="pointer-events-none absolute left-1/2 top-16 -z-10 h-[360px] w-[680px] -translate-x-1/2 rounded-full bg-gradient-to-r from-inspect/15 via-grid-violet/10 to-redline/15 blur-3xl dark:from-inspect/20 dark:via-grid-violet/15 dark:to-redline/15"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0.92, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="mx-auto max-w-3xl text-center"
        >
          {/* Release / Status Pill */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-border/80 bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-md">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
            <span className="font-mono text-[11px] text-foreground/90">
              {t("badge")}
            </span>
          </div>

          {/* Main Display Heading */}
          <h1 className="text-4xl font-extrabold leading-[1.08] tracking-[-0.035em] text-foreground sm:text-5xl md:text-6xl">
            <span className="block">{t("titleLine1")}</span>
            <span className="mt-1 block bg-gradient-to-r from-foreground via-foreground/90 to-muted-foreground bg-clip-text text-transparent">
              {t("titleLine2")}
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            {t("description")}
          </p>

          {/* Primary CTA Row */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <a
              href={primaryButton.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex h-12 cursor-pointer items-center gap-2.5 rounded-xl bg-primary px-6 text-sm font-semibold text-primary-foreground shadow-lg shadow-black/10 transition-all duration-200 hover:opacity-92 dark:shadow-black/40"
            >
              {primaryButton.icon}
              <span>{primaryButton.label}</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>

            <a
              href="https://github.com/isboyjc/gripper"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 cursor-pointer items-center gap-2 rounded-xl border border-border-strong/80 bg-surface/80 px-5 text-sm font-semibold text-foreground backdrop-blur-sm transition-colors duration-200 hover:bg-accent"
            >
              <Github className="h-4 w-4" />
              <span>{t("viewOnGitHub")}</span>
            </a>
          </div>

          {/* Secondary Browsers Inline Row */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
            <span>{t("alsoAvailable")}:</span>
            {otherButtons.map((button) => (
              <a
                key={button.id}
                href={button.href}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border/70 bg-surface/60 px-2.5 py-1 font-medium text-foreground/85 transition-colors hover:border-border-strong hover:bg-accent hover:text-foreground"
              >
                {button.icon}
                <span>{button.shortName}</span>
              </a>
            ))}
          </div>

          {/* Trust & Architecture Strip */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-t border-border/60 pt-6 text-xs text-muted-foreground">
            {trustItems.map(({ icon: Icon, label }) => (
              <span key={label} className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5 text-emerald" />
                <span>{label}</span>
              </span>
            ))}
          </div>
        </motion.div>

        {/* Showstopper Interactive Live Gripper Playground */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.12, ease: "easeOut" }}
        >
          <InteractivePlayground />
        </motion.div>
      </div>
    </section>
  );
}
