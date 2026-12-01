"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { motion } from "framer-motion";
import { Keyboard } from "lucide-react";
import { cn } from "@/lib/utils";

interface ShortcutItem {
  key: string;
  matchKey: string;
  requireShift?: boolean;
  requireAlt?: boolean;
  id:
    | "inspector"
    | "copyForAi"
    | "designOverlay"
    | "rulerGuides"
    | "colorPicker"
    | "layout"
    | "inspectAll"
    | "search"
    | "screenshot"
    | "regionScreenshot"
    | "fullScreenshot"
    | "wheelTraverse"
    | "sidePanel"
    | "selectParent"
    | "globalToggle"
    | "pause"
    | "shortcutsHelp"
    | "close";
  group: "tools" | "navigation" | "control";
}

const SHORTCUTS: ShortcutItem[] = [
  // Inspect, AI & Visual QA
  { key: "V", matchKey: "v", id: "inspector", group: "tools" },
  { key: "Shift+A", matchKey: "a", requireShift: true, id: "copyForAi", group: "tools" },
  { key: "Shift+D", matchKey: "d", requireShift: true, id: "designOverlay", group: "tools" },
  { key: "Shift+M", matchKey: "m", requireShift: true, id: "rulerGuides", group: "tools" },
  { key: "I", matchKey: "i", id: "colorPicker", group: "tools" },
  { key: "G", matchKey: "g", id: "layout", group: "tools" },
  { key: "A", matchKey: "a", id: "inspectAll", group: "tools" },
  { key: "F", matchKey: "f", id: "search", group: "tools" },

  // Capture, DOM & Panel
  { key: "C", matchKey: "c", id: "screenshot", group: "navigation" },
  { key: "Shift+C", matchKey: "c", requireShift: true, id: "regionScreenshot", group: "navigation" },
  { key: "Shift+S", matchKey: "s", requireShift: true, id: "fullScreenshot", group: "navigation" },
  { key: "Alt+Scroll", matchKey: "__wheel__", id: "wheelTraverse", group: "navigation" },
  { key: "S", matchKey: "s", id: "sidePanel", group: "navigation" },
  { key: "↑ / ↓", matchKey: "arrowup", id: "selectParent", group: "navigation" },

  // Session Control
  {
    key: "Alt+Shift+G",
    matchKey: "g",
    requireShift: true,
    requireAlt: true,
    id: "globalToggle",
    group: "control",
  },
  { key: "P", matchKey: "p", id: "pause", group: "control" },
  { key: "?", matchKey: "?", id: "shortcutsHelp", group: "control" },
  { key: "Esc", matchKey: "escape", id: "close", group: "control" },
];

export function Shortcuts() {
  const t = useTranslations("shortcuts");
  const [activeId, setActiveId] = useState<ShortcutItem["id"]>("copyForAi");
  const [pressedId, setPressedId] = useState<ShortcutItem["id"] | null>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return;
      }

      const normalized = e.key.toLowerCase();
      let found: ShortcutItem | undefined;

      if (normalized === "?" || (normalized === "/" && e.shiftKey)) {
        found = SHORTCUTS.find((s) => s.id === "shortcutsHelp");
      } else if (normalized === "arrowup" || normalized === "arrowdown") {
        found = SHORTCUTS.find((s) => s.id === "selectParent");
      } else {
        found = SHORTCUTS.find(
          (s) =>
            s.matchKey === normalized &&
            Boolean(s.requireShift) === e.shiftKey &&
            Boolean(s.requireAlt) === e.altKey
        );
      }

      if (found) {
        setActiveId(found.id);
        setPressedId(found.id);
      }
    };

    const onKeyUp = () => setPressedId(null);

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, []);

  const activeShortcut =
    SHORTCUTS.find((s) => s.id === activeId) ?? SHORTCUTS[0];

  const groups: Array<{ id: ShortcutItem["group"]; label: string }> = [
    { id: "tools", label: t("groups.tools") },
    { id: "navigation", label: t("groups.navigation") },
    { id: "control", label: t("groups.control") },
  ];

  const renderKeyButton = (shortcut: ShortcutItem) => {
    const isSelected = activeId === shortcut.id;
    const isPressed = pressedId === shortcut.id;
    return (
      <button
        key={shortcut.id}
        type="button"
        onClick={() => setActiveId(shortcut.id)}
        className={cn(
          "flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inspect/50",
          isSelected
            ? "border-inspect/50 bg-inspect/[0.06] text-foreground"
            : "border-border/80 bg-surface-subtle/40 text-foreground/85 hover:border-border-strong hover:bg-accent/60"
        )}
      >
        <span className="truncate text-xs font-medium sm:text-sm">
          {t(`items.${shortcut.id}.label`)}
        </span>
        <kbd
          className={cn(
            "keycap inline-flex h-7 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border px-2 font-mono text-[11px] font-bold transition-all duration-100",
            isSelected
              ? "border-inspect/40 bg-inspect text-white"
              : "border-border-strong/70 bg-surface text-foreground",
            isPressed && "keycap-pressed"
          )}
        >
          {shortcut.key}
        </kbd>
      </button>
    );
  };

  return (
    <section
      id="shortcuts"
      className="scroll-mt-24 border-y border-border/60 bg-surface-subtle/50 py-20 sm:py-28"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.4 }}
          className="mx-auto mb-12 max-w-2xl text-center"
        >
          <div className="mb-3 inline-flex items-center font-mono text-xs font-semibold uppercase tracking-widest text-emerald">
            {t("eyebrow")}
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            {t("title")}
          </h2>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            {t("subtitle")}
          </p>
        </motion.div>

        {/* Live Interactive Readout Bar */}
        <div className="mx-auto mb-8 flex max-w-5xl flex-col gap-3 rounded-2xl border border-border-strong/70 bg-surface p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div className="flex items-center gap-3.5">
            <kbd className="keycap inline-flex h-10 shrink-0 items-center justify-center whitespace-nowrap rounded-xl border border-inspect/40 bg-inspect/10 px-3 font-mono text-sm font-bold text-inspect">
              {activeShortcut.key}
            </kbd>
            <div>
              <div className="text-sm font-semibold text-foreground">
                {t(`items.${activeShortcut.id}.label`)}
              </div>
              <p className="text-xs text-muted-foreground">
                {t(`items.${activeShortcut.id}.detail`)}
              </p>
            </div>
          </div>
          <div className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-surface-subtle px-3 py-1 font-mono text-[11px] text-muted-foreground">
            <Keyboard className="h-3.5 w-3.5 text-emerald" />
            <span>{t("liveHint")}</span>
          </div>
        </div>

        {/* Grouped Interactive Keycap Deck */}
        <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-12">
          {/* Inspect, AI & Visual QA (8 items) */}
          <div className="rounded-2xl border border-border bg-surface p-5 lg:col-span-7">
            <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              {groups[0].label}
            </h3>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {SHORTCUTS.filter((s) => s.group === "tools").map(renderKeyButton)}
            </div>
          </div>

          {/* Right: Capture/DOM + Session Control */}
          <div className="flex flex-col gap-5 lg:col-span-5">
            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {groups[1].label}
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                {SHORTCUTS.filter((s) => s.group === "navigation").map(
                  renderKeyButton
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-5">
              <h3 className="mb-4 font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {groups[2].label}
              </h3>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {SHORTCUTS.filter((s) => s.group === "control").map(
                  renderKeyButton
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
