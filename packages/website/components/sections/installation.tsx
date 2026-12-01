"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { ArrowUpRight, Check, Copy, Terminal } from "lucide-react";
import { ChromeIcon } from "@/components/icons/ChromeIcon";
import { EdgeIcon } from "@/components/icons/EdgeIcon";
import { FirefoxIcon } from "@/components/icons/FirefoxIcon";
import { useBrowser } from "@/hooks/useBrowser";
import { STORE_URLS } from "./hero";
import { cn } from "@/lib/utils";

type TargetBrowser = "chrome" | "edge" | "firefox";

export function Installation() {
  const t = useTranslations("installation");
  const detectedBrowser = useBrowser();
  const [cliTarget, setCliTarget] = useState<TargetBrowser>("chrome");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const recommendedBrowser: TargetBrowser =
    detectedBrowser === "other" ? "chrome" : detectedBrowser;

  const stores: Array<{
    id: TargetBrowser;
    href: string;
    name: string;
    desc: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "chrome",
      href: STORE_URLS.chrome,
      name: t("stores.chrome.name"),
      desc: t("stores.chrome.desc"),
      icon: <ChromeIcon size={26} className="h-6 w-6" />,
    },
    {
      id: "edge",
      href: STORE_URLS.edge,
      name: t("stores.edge.name"),
      desc: t("stores.edge.desc"),
      icon: <EdgeIcon size={26} className="h-6 w-6" />,
    },
    {
      id: "firefox",
      href: STORE_URLS.firefox,
      name: t("stores.firefox.name"),
      desc: t("stores.firefox.desc"),
      icon: <FirefoxIcon size={26} className="h-6 w-6" />,
    },
  ];

  const handleCopy = (id: string, cmd: string) => {
    navigator.clipboard?.writeText(cmd).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => {
      setCopiedId((prev) => (prev === id ? null : prev));
    }, 1600);
  };

  const cloneCmd =
    "git clone https://github.com/isboyjc/gripper.git\ncd gripper && pnpm install";
  const buildCmd = `pnpm build:${cliTarget}`;
  const loadInstruction =
    cliTarget === "chrome"
      ? t("steps.loadChrome")
      : cliTarget === "edge"
      ? t("steps.loadEdge")
      : t("steps.loadFirefox");

  return (
    <section id="installation" className="scroll-mt-24 py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mx-auto mb-14 max-w-2xl text-center"
        >
          <div className="mb-3 inline-flex items-center font-mono text-xs font-semibold uppercase tracking-widest text-grid-violet">
            {t("eyebrow")}
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            {t("subtitle")}
          </p>
        </motion.div>

        <div className="grid gap-6 lg:grid-cols-2">
          {/* Left: Official Browser Stores */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4 }}
            className="flex flex-col rounded-2xl border border-border bg-surface p-6 sm:p-7"
          >
            <div className="mb-5">
              <h3 className="text-lg font-bold text-foreground">
                {t("fromStore")}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {t("fromStoreDesc")}
              </p>
            </div>

            <div className="flex flex-1 flex-col gap-3">
              {stores.map((store) => {
                const isRecommended = store.id === recommendedBrowser;
                return (
                  <a
                    key={store.id}
                    href={store.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={cn(
                      "group flex cursor-pointer items-center justify-between gap-4 rounded-xl border p-4 transition-all duration-200",
                      isRecommended
                        ? "border-inspect/50 bg-inspect/[0.04] hover:border-inspect hover:bg-inspect/[0.08]"
                        : "border-border bg-surface-subtle/40 hover:border-border-strong hover:bg-accent/60"
                    )}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-border bg-surface shadow-xs">
                        {store.icon}
                      </span>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">
                            {store.name}
                          </span>
                          {isRecommended && (
                            <span className="rounded-full bg-inspect/15 px-2 py-0.5 font-mono text-[10px] font-semibold text-inspect">
                              {t("recommended")}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {store.desc}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <span className="hidden items-center gap-1 rounded-full border border-emerald/25 bg-emerald/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald sm:inline-flex">
                        <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                        {t("availableNow")}
                      </span>
                      <ArrowUpRight className="h-4 w-4 text-muted-foreground transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-foreground" />
                    </div>
                  </a>
                );
              })}
            </div>
          </motion.div>

          {/* Right: Developer CLI Terminal */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="flex flex-col overflow-hidden rounded-2xl border border-border-strong/70 bg-[#0d0d11] text-zinc-100 shadow-lg"
          >
            {/* Terminal Chrome */}
            <div className="flex items-center justify-between border-b border-white/[0.08] bg-[#141419] px-4 py-3">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
                <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
                <span className="ml-2 inline-flex items-center gap-1.5 font-mono text-xs text-zinc-400">
                  <Terminal className="h-3.5 w-3.5" />
                  {t("manual")}
                </span>
              </div>

              {/* Target Browser Tabs */}
              <div className="flex rounded-lg border border-white/10 bg-[#0b0b0e] p-0.5">
                {(["chrome", "edge", "firefox"] as TargetBrowser[]).map(
                  (target) => (
                    <button
                      key={target}
                      type="button"
                      onClick={() => setCliTarget(target)}
                      className={cn(
                        "cursor-pointer rounded-md px-2.5 py-1 font-mono text-[11px] font-medium capitalize transition-colors",
                        cliTarget === target
                          ? "bg-white/15 text-white"
                          : "text-zinc-500 hover:text-zinc-300"
                      )}
                    >
                      {target}
                    </button>
                  )
                )}
              </div>
            </div>

            {/* Terminal Body */}
            <div className="flex flex-1 flex-col justify-between space-y-5 p-5 sm:p-6">
              <p className="text-xs leading-relaxed text-zinc-400">
                {t("manualDesc")}
              </p>

              <div className="space-y-4">
                {/* Step 1 */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-mono text-[11px]">
                      <span className="text-emerald">01</span> · {t("steps.clone")}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("clone", cloneCmd)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {copiedId === "clone" ? (
                        <>
                          <Check className="h-3 w-3 text-emerald" />
                          <span className="text-emerald">{t("copied")}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{t("copy")}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#08080b] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-zinc-200">
                    <code>
                      {cloneCmd.split("\n").map((line, i) => (
                        <span key={i} className="block">
                          <span className="select-none text-zinc-500">$ </span>
                          {line}
                        </span>
                      ))}
                    </code>
                  </pre>
                </div>

                {/* Step 2 */}
                <div>
                  <div className="mb-1.5 flex items-center justify-between text-xs text-zinc-400">
                    <span className="font-mono text-[11px]">
                      <span className="text-emerald">02</span> · {t("steps.build")}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy("build", buildCmd)}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-0.5 font-mono text-[11px] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {copiedId === "build" ? (
                        <>
                          <Check className="h-3 w-3 text-emerald" />
                          <span className="text-emerald">{t("copied")}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>{t("copy")}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-xl border border-white/[0.08] bg-[#08080b] px-3.5 py-2.5 font-mono text-xs text-sky-300">
                    <code>
                      <span className="select-none text-zinc-500">$ </span>
                      {buildCmd}
                    </code>
                  </pre>
                </div>

                {/* Step 3 */}
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] px-3.5 py-3 text-xs leading-relaxed text-zinc-300">
                  <span className="mr-2 font-mono text-[11px] text-emerald">
                    03
                  </span>
                  {loadInstruction}
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
