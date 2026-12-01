"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Github, Menu, X, ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/routing";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "./language-toggle";
import { Logo } from "./logo";
import { cn } from "@/lib/utils";
import packageJson from "@/package.json";

export function Navbar() {
  const t = useTranslations("nav");
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const navLinks = [
    { href: "#demo", label: t("demo") },
    { href: "#showcase", label: t("showcase") },
    { href: "#features", label: t("features") },
    { href: "#shortcuts", label: t("shortcuts") },
    { href: "#installation", label: t("installation") },
  ];

  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-6 sm:pt-4 pointer-events-none">
      <nav
        aria-label="Primary"
        className={cn(
          "pointer-events-auto mx-auto flex h-13 max-w-6xl items-center justify-between rounded-2xl border px-3.5 sm:px-4 transition-all duration-200",
          scrolled
            ? "border-border/90 bg-surface/85 shadow-lg shadow-black/[0.04] dark:shadow-black/40 backdrop-blur-xl"
            : "border-border/60 bg-surface/70 backdrop-blur-md"
        )}
      >
        {/* Brand */}
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="group flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inspect/50 rounded-lg"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background shadow-xs transition-colors group-hover:border-border-strong">
              <Logo size={18} />
            </span>
            <span className="text-base font-bold tracking-tight text-foreground">
              Gripper
            </span>
          </Link>
          <span className="hidden rounded-full border border-emerald/25 bg-emerald/10 px-2 py-0.5 font-mono text-[10px] font-medium text-emerald sm:inline-flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
            v{packageJson.version}
          </span>
        </div>

        {/* Center Nav Links */}
        <div className="hidden items-center gap-1 md:flex">
          {navLinks.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors duration-150 hover:bg-accent/70 hover:text-foreground"
            >
              {item.label}
            </a>
          ))}
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <a
            href="https://github.com/isboyjc/gripper"
            target="_blank"
            rel="noopener noreferrer"
            className="hidden h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/70 bg-surface/70 text-muted-foreground transition-colors duration-200 hover:border-border-strong hover:bg-accent hover:text-foreground sm:inline-flex"
            aria-label={t("github")}
          >
            <Github className="h-4 w-4" />
          </a>
          <LanguageToggle />
          <ThemeToggle />
          <a
            href="#installation"
            className="hidden h-8 cursor-pointer items-center gap-1 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground shadow-xs transition-opacity duration-150 hover:opacity-90 lg:inline-flex"
          >
            <span>{t("installNow")}</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-border/70 bg-surface/70 text-foreground transition-colors hover:bg-accent md:hidden"
            aria-label="Toggle menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </nav>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="pointer-events-auto mx-auto mt-2 max-w-6xl rounded-2xl border border-border bg-surface/95 p-3 shadow-xl backdrop-blur-xl md:hidden">
          <div className="flex flex-col gap-1">
            {navLinks.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-lg px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
              >
                {item.label}
              </a>
            ))}
            <div className="mt-2 flex items-center gap-2 border-t border-border pt-2">
              <a
                href="https://github.com/isboyjc/gripper"
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border px-3 py-2 text-xs font-medium text-foreground hover:bg-accent"
              >
                <Github className="h-3.5 w-3.5" />
                {t("github")}
              </a>
              <a
                href="#installation"
                onClick={() => setMobileOpen(false)}
                className="flex flex-1 items-center justify-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground"
              >
                {t("installNow")}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
