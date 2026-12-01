"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion, AnimatePresence } from "framer-motion";
import { Pointer, Hand, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

type ShowcaseTab = "inspector" | "xray";

export function Showcase() {
  const t = useTranslations("showcase");
  const [activeTab, setActiveTab] = useState<ShowcaseTab>("inspector");

  const tabs: Array<{
    id: ShowcaseTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    image: string;
    url: string;
    accent: string;
  }> = [
    {
      id: "inspector",
      label: t("tabs.inspector.label"),
      icon: Pointer,
      image: "/screenshots/inspector-demo.png",
      url: "dribbble.com — Redline Inspector + Box Model & CSS",
      accent: "text-redline",
    },
    {
      id: "xray",
      label: t("tabs.xray.label"),
      icon: Hand,
      image: "/screenshots/xray-demo.png",
      url: "dribbble.com — X-Ray Inspect All + Typography & 128 Assets",
      accent: "text-inspect",
    },
  ];

  const currentTab = tabs.find((tab) => tab.id === activeTab) ?? tabs[0];
  const highlights = t.raw(`tabs.${activeTab}.highlights`) as string[];

  return (
    <section
      id="showcase"
      className="scroll-mt-24 border-y border-border/60 bg-surface-subtle/50 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-semibold uppercase tracking-widest text-inspect">
            <span>{t("eyebrow")}</span>
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            {t("subtitle")}
          </p>
        </div>

        {/* Segmented Tab Switcher */}
        <div className="mt-10 flex justify-center">
          <div
            role="tablist"
            className="inline-flex flex-wrap justify-center gap-1 rounded-xl border border-border bg-surface p-1.5 shadow-xs"
          >
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-all duration-200 sm:text-sm",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Real Screenshot Frame */}
        <div className="mt-8 overflow-hidden rounded-2xl border border-border-strong/70 bg-[#111114] shadow-2xl shadow-black/15 dark:shadow-black/50">
          <div className="flex h-9 items-center justify-between border-b border-white/[0.08] bg-[#17171c] px-4">
            <div className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
            </div>
            <span className="truncate font-mono text-[11px] text-zinc-400">
              {currentTab.url}
            </span>
            <span className="hidden font-mono text-[10px] text-emerald sm:inline">
              LIVE CAPTURE
            </span>
          </div>

          <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0c0c0f]">
            <AnimatePresence mode="wait">
              <motion.img
                key={currentTab.id}
                src={currentTab.image}
                alt={currentTab.label}
                initial={{ opacity: 0, scale: 1.01 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                className="h-full w-full object-cover object-top"
              />
            </AnimatePresence>
          </div>
        </div>

        {/* Caption & 3 Highlight Callouts */}
        <div className="mt-6 grid gap-6 rounded-2xl border border-border bg-surface p-6 lg:grid-cols-[1fr_1.2fr] lg:items-center">
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t(`tabs.${activeTab}.caption`)}
          </p>
          <ul className="grid gap-2.5 sm:grid-cols-1">
            {highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm font-medium text-foreground"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
