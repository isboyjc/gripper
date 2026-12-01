"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  Pointer,
  Hand,
  Grid3x3,
  Pipette,
  Copy,
  Check,
  Sparkles,
  ArrowRight,
  Layers,
  Type,
  ChevronDown,
  Code2,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { cn } from "@/lib/utils";

type PlaygroundMode = "inspector" | "xray" | "layout" | "eyedropper";
type ColorFormat = "HEX" | "RGB" | "OKLCH";
type AiMode = "rebuild" | "fix" | "spec";
type StyleView = "css" | "tailwind";

interface RelativeRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
}

interface NodeMeta {
  id: string;
  selector: string;
  tag: string;
  component: string;
  sourceFile: string;
  contrast: string;
  tailwind: string;
  sampleHex: string;
  sampleRgb: string;
  sampleHsl: string;
  margin: [number, number, number, number];
  border: [number, number, number, number];
  padding: [number, number, number, number];
  css: Record<string, string>;
  colors: Array<{ label: string; hex: string; rgb: string; oklch: string }>;
  typography: {
    font: string;
    size: string;
    weight: string;
    lineHeight: string;
  };
}

const NODE_META: Record<string, NodeMeta> = {
  "nav-bar": {
    id: "nav-bar",
    selector: "header.studio-nav",
    tag: "header",
    component: "StudioNavbar",
    sourceFile: "src/components/Navbar.tsx:18",
    contrast: "17.4:1 AAA",
    tailwind: "flex items-center justify-between px-3.5 py-2.5 rounded-[10px] border-b border-white/10",
    sampleHex: "#18181B",
    sampleRgb: "rgb(24, 24, 27)",
    sampleHsl: "hsl(240, 6%, 10%)",
    margin: [0, 0, 20, 0],
    border: [0, 0, 1, 0],
    padding: [10, 14, 10, 14],
    css: {
      display: "flex",
      "align-items": "center",
      "justify-content": "space-between",
      padding: "10px 14px",
      "border-radius": "10px",
      "border-bottom": "1px solid rgba(255,255,255,0.08)",
    },
    colors: [
      { label: "bg", hex: "#18181B", rgb: "rgb(24, 24, 27)", oklch: "oklch(21.0% 0.006 286)" },
      { label: "text", hex: "#FAFAFA", rgb: "rgb(250, 250, 250)", oklch: "oklch(98.5% 0 0)" },
      { label: "accent", hex: "#3B82F6", rgb: "rgb(59, 130, 246)", oklch: "oklch(62.3% 0.214 260)" },
    ],
    typography: { font: "Inter", size: "12px", weight: "600", lineHeight: "16px" },
  },
  "status-badge": {
    id: "status-badge",
    selector: "span.release-badge",
    tag: "span",
    component: "ReleasePill",
    sourceFile: "src/components/Hero.tsx:31",
    contrast: "7.8:1 AAA",
    tailwind: "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium text-emerald-500",
    sampleHex: "#10B981",
    sampleRgb: "rgb(16, 185, 129)",
    sampleHsl: "hsl(160, 84%, 39%)",
    margin: [0, 0, 12, 0],
    border: [1, 1, 1, 1],
    padding: [4, 10, 4, 10],
    css: {
      display: "inline-flex",
      "align-items": "center",
      gap: "6px",
      padding: "4px 10px",
      "border-radius": "9999px",
      color: "#10B981",
      "font-size": "11px",
      "font-weight": "500",
    },
    colors: [
      { label: "text", hex: "#10B981", rgb: "rgb(16, 185, 129)", oklch: "oklch(69.6% 0.170 162)" },
      { label: "bg", hex: "#064E3B", rgb: "rgb(6, 78, 59)", oklch: "oklch(37.8% 0.077 169)" },
    ],
    typography: { font: "JetBrains Mono", size: "11px", weight: "500", lineHeight: "16px" },
  },
  "hero-heading": {
    id: "hero-heading",
    selector: "h2.hero-heading",
    tag: "h2",
    component: "HeroHeadline",
    sourceFile: "src/components/Hero.tsx:42",
    contrast: "16.8:1 AAA",
    tailwind: "text-[28px] font-bold leading-[1.18] tracking-[-0.03em] text-zinc-100",
    sampleHex: "#F4F4F5",
    sampleRgb: "rgb(244, 244, 245)",
    sampleHsl: "hsl(240, 5%, 96%)",
    margin: [0, 0, 10, 0],
    border: [0, 0, 0, 0],
    padding: [0, 0, 0, 0],
    css: {
      "font-family": '"Inter", "PingFang SC", sans-serif',
      "font-size": "28px",
      "font-weight": "700",
      "line-height": "1.18",
      "letter-spacing": "-0.03em",
      color: "#F4F4F5",
    },
    colors: [
      { label: "text", hex: "#F4F4F5", rgb: "rgb(244, 244, 245)", oklch: "oklch(96.7% 0.001 286)" },
      { label: "accent", hex: "#F43F5E", rgb: "rgb(244, 63, 94)", oklch: "oklch(64.5% 0.246 16)" },
    ],
    typography: { font: "Inter", size: "28px", weight: "700", lineHeight: "33px" },
  },
  "hero-subcopy": {
    id: "hero-subcopy",
    selector: "p.hero-subcopy",
    tag: "p",
    component: "HeroCopy",
    sourceFile: "src/components/Hero.tsx:49",
    contrast: "7.2:1 AAA",
    tailwind: "max-w-[440px] text-[13px] leading-relaxed text-zinc-400",
    sampleHex: "#A1A1AA",
    sampleRgb: "rgb(161, 161, 170)",
    sampleHsl: "hsl(240, 5%, 65%)",
    margin: [0, 0, 18, 0],
    border: [0, 0, 0, 0],
    padding: [0, 0, 0, 0],
    css: {
      "font-size": "13px",
      "font-weight": "400",
      "line-height": "1.6",
      color: "#A1A1AA",
      "max-width": "440px",
    },
    colors: [
      { label: "text", hex: "#A1A1AA", rgb: "rgb(161, 161, 170)", oklch: "oklch(70.5% 0.015 286)" },
    ],
    typography: { font: "Inter", size: "13px", weight: "400", lineHeight: "21px" },
  },
  "btn-primary": {
    id: "btn-primary",
    selector: "button.btn-primary",
    tag: "button",
    component: "PrimaryButton",
    sourceFile: "src/components/Button.tsx:14",
    contrast: "4.6:1 AA",
    tailwind: "inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-500 text-white font-semibold",
    sampleHex: "#3B82F6",
    sampleRgb: "rgb(59, 130, 246)",
    sampleHsl: "hsl(217, 91%, 60%)",
    margin: [0, 10, 0, 0],
    border: [0, 0, 0, 0],
    padding: [8, 16, 8, 16],
    css: {
      display: "inline-flex",
      "align-items": "center",
      gap: "6px",
      padding: "8px 16px",
      "border-radius": "8px",
      "background-color": "#3B82F6",
      color: "#FFFFFF",
      "font-weight": "600",
    },
    colors: [
      { label: "bg", hex: "#3B82F6", rgb: "rgb(59, 130, 246)", oklch: "oklch(62.3% 0.214 260)" },
      { label: "text", hex: "#FFFFFF", rgb: "rgb(255, 255, 255)", oklch: "oklch(100.0% 0 0)" },
    ],
    typography: { font: "Inter", size: "12px", weight: "600", lineHeight: "16px" },
  },
  "btn-secondary": {
    id: "btn-secondary",
    selector: "button.btn-ghost",
    tag: "button",
    component: "SecondaryButton",
    sourceFile: "src/components/Button.tsx:28",
    contrast: "11.5:1 AAA",
    tailwind: "inline-flex items-center px-3.5 py-2 rounded-lg border border-zinc-700 bg-zinc-800 text-zinc-200",
    sampleHex: "#27272A",
    sampleRgb: "rgb(39, 39, 42)",
    sampleHsl: "hsl(240, 4%, 16%)",
    margin: [0, 0, 0, 0],
    border: [1, 1, 1, 1],
    padding: [8, 14, 8, 14],
    css: {
      display: "inline-flex",
      "align-items": "center",
      padding: "8px 14px",
      "border-radius": "8px",
      border: "1px solid #3F3F46",
      "background-color": "#27272A",
      color: "#E4E4E7",
    },
    colors: [
      { label: "bg", hex: "#27272A", rgb: "rgb(39, 39, 42)", oklch: "oklch(27.4% 0.006 286)" },
      { label: "border", hex: "#3F3F46", rgb: "rgb(63, 63, 70)", oklch: "oklch(37.0% 0.013 286)" },
    ],
    typography: { font: "Inter", size: "12px", weight: "500", lineHeight: "16px" },
  },
  "card-spacing": {
    id: "card-spacing",
    selector: "div.metric-card.redline",
    tag: "div",
    component: "MetricCard",
    sourceFile: "src/components/MetricCard.tsx:12",
    contrast: "5.2:1 AA",
    tailwind: "flex flex-col gap-1.5 px-4 py-3.5 rounded-xl bg-zinc-950 border border-white/10",
    sampleHex: "#F43F5E",
    sampleRgb: "rgb(244, 63, 94)",
    sampleHsl: "hsl(350, 89%, 60%)",
    margin: [0, 0, 0, 0],
    border: [1, 1, 1, 1],
    padding: [14, 16, 14, 16],
    css: {
      display: "flex",
      "flex-direction": "column",
      gap: "6px",
      padding: "14px 16px",
      "border-radius": "12px",
      "background-color": "#141418",
      border: "1px solid rgba(255,255,255,0.08)",
    },
    colors: [
      { label: "accent", hex: "#F43F5E", rgb: "rgb(244, 63, 94)", oklch: "oklch(64.5% 0.246 16)" },
      { label: "bg", hex: "#141418", rgb: "rgb(20, 20, 24)", oklch: "oklch(19.2% 0.008 285)" },
    ],
    typography: { font: "JetBrains Mono", size: "18px", weight: "700", lineHeight: "24px" },
  },
  "card-type": {
    id: "card-type",
    selector: "div.metric-card.typography",
    tag: "div",
    component: "MetricCard",
    sourceFile: "src/components/MetricCard.tsx:24",
    contrast: "6.4:1 AA",
    tailwind: "flex flex-col gap-1.5 px-4 py-3.5 rounded-xl bg-zinc-950 border border-white/10",
    sampleHex: "#3B82F6",
    sampleRgb: "rgb(59, 130, 246)",
    sampleHsl: "hsl(217, 91%, 60%)",
    margin: [0, 0, 0, 0],
    border: [1, 1, 1, 1],
    padding: [14, 16, 14, 16],
    css: {
      display: "flex",
      "flex-direction": "column",
      gap: "6px",
      padding: "14px 16px",
      "border-radius": "12px",
      "background-color": "#141418",
      border: "1px solid rgba(255,255,255,0.08)",
    },
    colors: [
      { label: "accent", hex: "#3B82F6", rgb: "rgb(59, 130, 246)", oklch: "oklch(62.3% 0.214 260)" },
      { label: "bg", hex: "#141418", rgb: "rgb(20, 20, 24)", oklch: "oklch(19.2% 0.008 285)" },
    ],
    typography: { font: "JetBrains Mono", size: "18px", weight: "700", lineHeight: "24px" },
  },
};

function computeRelativeRect(el: Element, container: DOMRect): RelativeRect {
  const r = el.getBoundingClientRect();
  return {
    top: r.top - container.top,
    left: r.left - container.left,
    width: r.width,
    height: r.height,
    right: r.right - container.left,
    bottom: r.bottom - container.top,
  };
}

interface DistanceSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  value: number;
  orientation: "h" | "v";
}

function computeDistanceSegments(a: RelativeRect, b: RelativeRect): DistanceSegment[] {
  const segments: DistanceSegment[] = [];

  // Vertical gap between disjoint rects
  const hCenter =
    Math.max(a.left, b.left) < Math.min(a.right, b.right)
      ? (Math.max(a.left, b.left) + Math.min(a.right, b.right)) / 2
      : b.left + b.width / 2;

  if (b.top > a.bottom + 1) {
    segments.push({
      x1: hCenter,
      y1: a.bottom,
      x2: hCenter,
      y2: b.top,
      value: Math.round(b.top - a.bottom),
      orientation: "v",
    });
  } else if (a.top > b.bottom + 1) {
    segments.push({
      x1: hCenter,
      y1: b.bottom,
      x2: hCenter,
      y2: a.top,
      value: Math.round(a.top - b.bottom),
      orientation: "v",
    });
  }

  // Horizontal gap between disjoint rects
  const vCenter =
    Math.max(a.top, b.top) < Math.min(a.bottom, b.bottom)
      ? (Math.max(a.top, b.top) + Math.min(a.bottom, b.bottom)) / 2
      : b.top + b.height / 2;

  if (b.left > a.right + 1) {
    segments.push({
      x1: a.right,
      y1: vCenter,
      x2: b.left,
      y2: vCenter,
      value: Math.round(b.left - a.right),
      orientation: "h",
    });
  } else if (a.left > b.right + 1) {
    segments.push({
      x1: b.right,
      y1: vCenter,
      x2: a.left,
      y2: vCenter,
      value: Math.round(a.left - b.right),
      orientation: "h",
    });
  }

  return segments;
}

export function InteractivePlayground() {
  const t = useTranslations("playground");
  const locale = useLocale();
  const canvasRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<PlaygroundMode>("inspector");
  const [selectedId, setSelectedId] = useState<string>("hero-heading");
  const [hoveredId, setHoveredId] = useState<string | null>("card-spacing");
  const [hasUserHovered, setHasUserHovered] = useState(false);
  const [rects, setRects] = useState<Record<string, RelativeRect>>({});
  const [layoutRects, setLayoutRects] = useState<{
    grid?: RelativeRect;
    flexNav?: RelativeRect;
    flexBtns?: RelativeRect;
  }>({});
  const [colorFormat, setColorFormat] = useState<ColorFormat>("HEX");
  const [aiMode, setAiMode] = useState<AiMode>("rebuild");
  const [styleView, setStyleView] = useState<StyleView>("css");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [loupe, setLoupe] = useState<{
    visible: boolean;
    x: number;
    y: number;
    hex: string;
    rgb: string;
  }>({ visible: false, x: 180, y: 140, hex: "#3B82F6", rgb: "rgb(59, 130, 246)" });
  const [toastColor, setToastColor] = useState<string | null>(null);

  const measureAll = useCallback(() => {
    const container = canvasRef.current;
    if (!container) return;
    const containerRect = container.getBoundingClientRect();
    const nextRects: Record<string, RelativeRect> = {};

    container.querySelectorAll("[data-node-id]").forEach((el) => {
      const id = el.getAttribute("data-node-id");
      if (id) {
        nextRects[id] = computeRelativeRect(el, containerRect);
      }
    });

    const gridEl = container.querySelector("[data-layout='grid']");
    const flexNavEl = container.querySelector("[data-layout='flex-nav']");
    const flexBtnsEl = container.querySelector("[data-layout='flex-btns']");

    setRects(nextRects);
    setLayoutRects({
      grid: gridEl ? computeRelativeRect(gridEl, containerRect) : undefined,
      flexNav: flexNavEl ? computeRelativeRect(flexNavEl, containerRect) : undefined,
      flexBtns: flexBtnsEl ? computeRelativeRect(flexBtnsEl, containerRect) : undefined,
    });
  }, []);

  useEffect(() => {
    measureAll();
    const ro = new ResizeObserver(() => measureAll());
    if (canvasRef.current) ro.observe(canvasRef.current);
    window.addEventListener("resize", measureAll);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measureAll);
    };
  }, [measureAll]);

  const handleCopy = useCallback((key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1600);
  }, []);

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!canvasRef.current) return;
    const target = (e.target as HTMLElement).closest("[data-node-id]") as HTMLElement | null;
    const nodeId = target?.getAttribute("data-node-id") ?? null;

    if (mode === "inspector") {
      setHasUserHovered(true);
      setHoveredId(nodeId);
    } else if (mode === "eyedropper") {
      const bounds = canvasRef.current.getBoundingClientRect();
      const x = e.clientX - bounds.left;
      const y = e.clientY - bounds.top;
      const meta = nodeId ? NODE_META[nodeId] : null;
      setLoupe({
        visible: true,
        x,
        y,
        hex: meta?.sampleHex ?? "#0F0F13",
        rgb: meta?.sampleRgb ?? "rgb(15, 15, 19)",
      });
    }
  };

  const handleCanvasMouseLeave = () => {
    if (mode === "inspector" && hasUserHovered) {
      setHoveredId(null);
    }
    if (mode === "eyedropper") {
      setLoupe((prev) => ({ ...prev, visible: false }));
    }
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (mode === "eyedropper") {
      navigator.clipboard?.writeText(loupe.hex).catch(() => {});
      setToastColor(loupe.hex);
      window.setTimeout(() => setToastColor(null), 1800);
      return;
    }

    const target = (e.target as HTMLElement).closest("[data-node-id]") as HTMLElement | null;
    const nodeId = target?.getAttribute("data-node-id");
    if (nodeId && NODE_META[nodeId]) {
      setSelectedId(nodeId);
    }
  };

  const selectedMeta = NODE_META[selectedId] ?? NODE_META["hero-heading"];
  const selectedRect = rects[selectedId];
  const hoveredRect = hoveredId && hoveredId !== selectedId ? rects[hoveredId] : undefined;
  const hoveredMeta = hoveredId ? NODE_META[hoveredId] : undefined;
  const distanceSegments =
    mode === "inspector" && selectedRect && hoveredRect
      ? computeDistanceSegments(selectedRect, hoveredRect)
      : [];

  const modeHints: Record<PlaygroundMode, string> = {
    inspector: t("hintInspector"),
    xray: t("hintXray"),
    layout: t("hintLayout"),
    eyedropper: t("hintEyedropper"),
  };

  const cssString = Object.entries(selectedMeta.css)
    .map(([k, v]) => `${k}: ${v};`)
    .join("\n");

  const toolbarModes: Array<{
    id: PlaygroundMode;
    label: string;
    shortcut: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "inspector", label: t("modes.inspector"), shortcut: "V", icon: Pointer },
    { id: "xray", label: t("modes.xray"), shortcut: "A", icon: Hand },
    { id: "layout", label: t("modes.layout"), shortcut: "G", icon: Grid3x3 },
    { id: "eyedropper", label: t("modes.eyedropper"), shortcut: "I", icon: Pipette },
  ];

  const navItems = t.raw("canvas.navItems") as string[];

  return (
    <div id="demo" className="scroll-mt-24 mx-auto mt-14 max-w-6xl">
      {/* Live Interactive Banner */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
        <div className="inline-flex items-center gap-2 text-xs font-medium text-muted-foreground">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald opacity-70" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald" />
          </span>
          <span className="font-mono text-foreground">{t("badge")}</span>
        </div>
        <p className="text-xs text-muted-foreground">{modeHints[mode]}</p>
      </div>

      {/* Browser Frame */}
      <div className="overflow-hidden rounded-2xl border border-border-strong/70 bg-[#0c0c0f] text-zinc-100 shadow-2xl shadow-black/20 dark:shadow-black/60">
        {/* Browser Chrome Top Bar */}
        <div className="flex h-10 items-center justify-between border-b border-white/[0.08] bg-[#141418] px-3.5">
          <div className="flex items-center gap-2">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]/90" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]/90" />
          </div>

          <div className="hidden items-center gap-2 rounded-md border border-white/[0.07] bg-[#0c0c0f] px-3 py-1 font-mono text-[11px] text-zinc-400 sm:flex">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
            <span>https://acme.studio/design-review</span>
          </div>

          {/* Active Gripper Extension Icon in Browser Toolbar */}
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-md border border-emerald/30 bg-emerald/15 px-2 py-0.5 text-[10px] font-medium text-emerald">
              <Logo size={12} forceWhite className="!text-emerald" />
              <span className="font-mono">Active</span>
            </div>
          </div>
        </div>

        {/* Main Browser Viewport + Synchronized Gripper Side Panel */}
        <div className="grid lg:grid-cols-[1fr_310px]">
          {/* Left: Interactive Mock Webpage Canvas */}
          <div
            ref={canvasRef}
            onMouseMove={handleCanvasMouseMove}
            onMouseLeave={handleCanvasMouseLeave}
            onClick={handleCanvasClick}
            className={cn(
              "relative min-h-[450px] select-none overflow-hidden bg-[#0a0a0e] p-5 pb-20 sm:p-7 sm:pb-24",
              mode === "eyedropper" ? "cursor-crosshair" : "cursor-default"
            )}
          >
            {/* Subtle background radial light inside mock page */}
            <div
              className="pointer-events-none absolute -top-24 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-inspect/15 blur-3xl"
              aria-hidden="true"
            />

            {/* Mock App Header */}
            <div
              data-node-id="nav-bar"
              data-layout="flex-nav"
              className="relative mb-7 flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-inspect/20 text-inspect">
                  <Sparkles className="h-3.5 w-3.5" />
                </span>
                <span className="text-xs font-semibold tracking-tight text-zinc-100">
                  {t("canvas.brand")}
                </span>
              </div>
              <div className="hidden items-center gap-4 text-[11px] text-zinc-400 sm:flex">
                {navItems.map((item) => (
                  <span key={item}>{item}</span>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-redline" />
                <span className="h-2 w-2 rounded-full bg-margin-amber" />
                <span className="h-2 w-2 rounded-full bg-emerald" />
              </div>
            </div>

            {/* Mock Hero Block */}
            <div className="relative mb-6 max-w-md">
              <div className="mb-3">
                <span
                  data-node-id="status-badge"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald/30 bg-emerald/10 px-2.5 py-1 font-mono text-[11px] font-medium text-emerald"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald" />
                  {t("canvas.statusBadge")}
                </span>
              </div>

              <h3
                data-node-id="hero-heading"
                className="mb-4 text-2xl font-bold leading-[1.18] tracking-tight text-zinc-50 sm:text-[28px]"
              >
                {t("canvas.headline")}
              </h3>

              <p
                data-node-id="hero-subcopy"
                className="mb-5 text-[13px] leading-relaxed text-zinc-400"
              >
                {t("canvas.subcopy")}
              </p>

              <div data-layout="flex-btns" className="inline-flex flex-wrap items-center gap-2.5">
                <span
                  data-node-id="btn-primary"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-inspect px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-inspect/30"
                >
                  {t("canvas.primaryBtn")}
                  <ArrowRight className="h-3.5 w-3.5" />
                </span>
                <span
                  data-node-id="btn-secondary"
                  className="inline-flex items-center rounded-lg border border-white/15 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200"
                >
                  {t("canvas.secondaryBtn")}
                </span>
              </div>
            </div>

            {/* Mock 2-Column Grid Cards */}
            <div
              data-layout="grid"
              className="relative grid gap-3 sm:grid-cols-2"
            >
              <div
                data-node-id="card-spacing"
                className="rounded-xl border border-white/[0.08] bg-[#131318] p-4"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    {t("canvas.card1Title")}
                  </span>
                  <Layers className="h-3.5 w-3.5 text-redline" />
                </div>
                <div className="font-mono text-xl font-bold text-redline">
                  {t("canvas.card1Value")}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {t("canvas.card1Meta")}
                </p>
              </div>

              <div
                data-node-id="card-type"
                className="rounded-xl border border-white/[0.08] bg-[#131318] p-4"
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-zinc-300">
                    {t("canvas.card2Title")}
                  </span>
                  <Type className="h-3.5 w-3.5 text-grid-violet" />
                </div>
                <div className="font-mono text-xl font-bold text-grid-violet">
                  {t("canvas.card2Value")}
                </div>
                <p className="mt-1 text-[11px] text-zinc-500">
                  {t("canvas.card2Meta")}
                </p>
              </div>
            </div>

            {/* ===== OVERLAY LAYER 1: INSPECTOR MODE ===== */}
            {mode === "inspector" && selectedRect && (
              <div className="pointer-events-none absolute inset-0 z-10">
                {/* Dashed viewport alignment guide lines */}
                <div
                  className="absolute border-l border-dashed border-zinc-500/35"
                  style={{ left: selectedRect.left, top: 0, bottom: 0 }}
                />
                <div
                  className="absolute border-l border-dashed border-zinc-500/35"
                  style={{ left: selectedRect.right, top: 0, bottom: 0 }}
                />
                <div
                  className="absolute border-t border-dashed border-zinc-500/35"
                  style={{ top: selectedRect.top, left: 0, right: 0 }}
                />
                <div
                  className="absolute border-t border-dashed border-zinc-500/35"
                  style={{ top: selectedRect.bottom, left: 0, right: 0 }}
                />

                {/* Selected element redline hatch box */}
                <div
                  className="bg-redline-hatch absolute border border-redline transition-all duration-150"
                  style={{
                    top: selectedRect.top,
                    left: selectedRect.left,
                    width: selectedRect.width,
                    height: selectedRect.height,
                  }}
                >
                  <span className="absolute -top-5 left-0 whitespace-nowrap bg-redline px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                    {selectedMeta.selector}
                  </span>
                  <span className="absolute -bottom-[18px] right-0 whitespace-nowrap bg-redline px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
                    {Math.round(selectedRect.width)} × {Math.round(selectedRect.height)}
                  </span>
                </div>

                {/* Hovered element cobalt highlight box */}
                {hoveredRect && hoveredMeta && (
                  <div
                    className="absolute border border-inspect bg-inspect/10 transition-all duration-75"
                    style={{
                      top: hoveredRect.top,
                      left: hoveredRect.left,
                      width: hoveredRect.width,
                      height: hoveredRect.height,
                    }}
                  >
                    <span className="absolute -top-5 left-0 whitespace-nowrap bg-inspect px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      {hoveredMeta.selector}
                    </span>
                    <span className="absolute -bottom-[18px] right-0 whitespace-nowrap bg-inspect px-1.5 py-0.5 font-mono text-[9px] font-medium text-white">
                      {Math.round(hoveredRect.width)} × {Math.round(hoveredRect.height)}
                    </span>
                  </div>
                )}

                {/* Live Redline Distance Lines */}
                {distanceSegments.map((seg, idx) =>
                  seg.orientation === "v" ? (
                    <React.Fragment key={idx}>
                      <div
                        className="absolute w-px bg-redline"
                        style={{
                          left: seg.x1,
                          top: Math.min(seg.y1, seg.y2),
                          height: Math.abs(seg.y2 - seg.y1),
                        }}
                      />
                      <div
                        className="absolute h-px w-2 bg-redline"
                        style={{ left: seg.x1 - 4, top: seg.y1 }}
                      />
                      <div
                        className="absolute h-px w-2 bg-redline"
                        style={{ left: seg.x1 - 4, top: seg.y2 }}
                      />
                      <span
                        className="absolute -translate-y-1/2 rounded-xs bg-redline px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm"
                        style={{
                          left: seg.x1 + 6,
                          top: (seg.y1 + seg.y2) / 2,
                        }}
                      >
                        {seg.value}px
                      </span>
                    </React.Fragment>
                  ) : (
                    <React.Fragment key={idx}>
                      <div
                        className="absolute h-px bg-redline"
                        style={{
                          top: seg.y1,
                          left: Math.min(seg.x1, seg.x2),
                          width: Math.abs(seg.x2 - seg.x1),
                        }}
                      />
                      <div
                        className="absolute h-2 w-px bg-redline"
                        style={{ top: seg.y1 - 4, left: seg.x1 }}
                      />
                      <div
                        className="absolute h-2 w-px bg-redline"
                        style={{ top: seg.y1 - 4, left: seg.x2 }}
                      />
                      <span
                        className="absolute -translate-x-1/2 rounded-xs bg-redline px-1.5 py-0.5 font-mono text-[10px] font-bold text-white shadow-sm"
                        style={{
                          left: (seg.x1 + seg.x2) / 2,
                          top: seg.y1 - 22,
                        }}
                      >
                        {seg.value}px
                      </span>
                    </React.Fragment>
                  )
                )}
              </div>
            )}

            {/* ===== OVERLAY LAYER 2: INSPECT ALL (X-RAY) MODE ===== */}
            {mode === "xray" && (
              <div className="pointer-events-none absolute inset-0 z-10">
                {Object.entries(rects).map(([id, r]) => {
                  const meta = NODE_META[id];
                  if (!meta) return null;
                  return (
                    <div
                      key={id}
                      className="absolute border border-inspect/80 bg-inspect/[0.04]"
                      style={{
                        top: r.top,
                        left: r.left,
                        width: r.width,
                        height: r.height,
                      }}
                    >
                      <span className="absolute left-0.5 top-0.5 rounded-xs bg-inspect/90 px-1 py-0.5 font-mono text-[8px] font-semibold leading-none text-white">
                        {meta.tag} {Math.round(r.width)}×{Math.round(r.height)}
                      </span>
                    </div>
                  );
                })}
                {/* Show sibling gap indicator between the two cards */}
                {rects["card-spacing"] && rects["card-type"] && rects["card-type"].left > rects["card-spacing"].right && (
                  <div
                    className="absolute flex items-center justify-center"
                    style={{
                      left: rects["card-spacing"].right,
                      top: rects["card-spacing"].top + rects["card-spacing"].height / 2 - 9,
                      width: rects["card-type"].left - rects["card-spacing"].right,
                      height: 18,
                    }}
                  >
                    <span className="rounded-xs bg-redline px-1 py-0.5 font-mono text-[9px] font-bold text-white">
                      {Math.round(rects["card-type"].left - rects["card-spacing"].right)}
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* ===== OVERLAY LAYER 3: GRID / FLEX VISUALIZER MODE ===== */}
            {mode === "layout" && (
              <div className="pointer-events-none absolute inset-0 z-10">
                {layoutRects.grid && (
                  <div
                    className="absolute border-2 border-grid-violet bg-grid-violet/[0.08]"
                    style={{
                      top: layoutRects.grid.top,
                      left: layoutRects.grid.left,
                      width: layoutRects.grid.width,
                      height: layoutRects.grid.height,
                    }}
                  >
                    {/* Vertical grid divider */}
                    <div
                      className="absolute inset-y-0 left-1/2 w-3 -translate-x-1/2 border-x border-dashed border-grid-violet/70 bg-grid-violet/15"
                    />
                    <span className="absolute -top-5 left-0 rounded-xs bg-grid-violet px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      Grid 1×2 · gap:12px
                    </span>
                  </div>
                )}

                {layoutRects.flexNav && (
                  <div
                    className="absolute border-2 border-emerald bg-emerald/[0.06]"
                    style={{
                      top: layoutRects.flexNav.top,
                      left: layoutRects.flexNav.left,
                      width: layoutRects.flexNav.width,
                      height: layoutRects.flexNav.height,
                    }}
                  >
                    <div className="absolute inset-x-3 top-1/2 h-0.5 -translate-y-1/2 bg-emerald/45" />
                    <span className="absolute -top-5 left-0 rounded-xs bg-emerald px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      Flex row · justify-between
                    </span>
                  </div>
                )}

                {layoutRects.flexBtns && (
                  <div
                    className="absolute border-2 border-emerald bg-emerald/[0.08]"
                    style={{
                      top: layoutRects.flexBtns.top,
                      left: layoutRects.flexBtns.left,
                      width: layoutRects.flexBtns.width,
                      height: layoutRects.flexBtns.height,
                    }}
                  >
                    <span className="absolute -top-5 left-0 whitespace-nowrap rounded-xs bg-emerald px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white">
                      Flex row · gap:10px
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* ===== OVERLAY LAYER 4: EYEDROPPER MAGNIFIER ===== */}
            {mode === "eyedropper" && loupe.visible && (
              <div
                className="pointer-events-none absolute z-30 w-36 overflow-hidden rounded-xl border border-white/20 bg-[#111115] shadow-2xl"
                style={{
                  left: Math.min(Math.max(loupe.x + 18, 12), 340),
                  top: Math.max(loupe.y - 80, 12),
                }}
              >
                <div className="grid grid-cols-7 gap-px bg-black/50 p-1">
                  {Array.from({ length: 49 }).map((_, idx) => {
                    const isCenter = idx === 24;
                    const opacity =
                      idx % 3 === 0 ? 0.88 : idx % 2 === 0 ? 0.94 : 1;
                    return (
                      <div
                        key={idx}
                        className={cn(
                          "aspect-square rounded-[1px]",
                          isCenter && "ring-2 ring-white"
                        )}
                        style={{
                          backgroundColor: loupe.hex,
                          opacity: isCenter ? 1 : opacity,
                        }}
                      />
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 border-t border-white/10 px-2.5 py-2">
                  <span
                    className="h-5 w-5 shrink-0 rounded border border-white/25"
                    style={{ backgroundColor: loupe.hex }}
                  />
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-bold text-white">
                      {loupe.hex}
                    </div>
                    <div className="truncate font-mono text-[9px] text-zinc-400">
                      {loupe.rgb}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Color Copied Toast */}
            {toastColor && (
              <div className="absolute right-4 top-4 z-30 flex items-center gap-2 rounded-lg border border-emerald/40 bg-[#141418]/95 px-3 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-md">
                <span
                  className="h-3.5 w-3.5 rounded-xs border border-white/30"
                  style={{ backgroundColor: toastColor }}
                />
                <span className="font-mono">{toastColor}</span>
                <span className="text-emerald">· {t("copiedColor")}</span>
              </div>
            )}

            {/* Authentic Floating Gripper Bottom Toolbar */}
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-3.5 left-1/2 z-20 flex w-max max-w-[calc(100%-24px)] -translate-x-1/2 items-center gap-1 overflow-x-auto rounded-xl border border-white/15 bg-[#16161b]/95 p-1.5 shadow-2xl shadow-black/70 backdrop-blur-xl"
            >
              {toolbarModes.map((item) => {
                const Icon = item.icon;
                const active = mode === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setMode(item.id)}
                    className={cn(
                      "group relative flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors duration-150",
                      active
                        ? "bg-white/15 text-white ring-1 ring-inspect/50"
                        : "text-zinc-400 hover:bg-white/[0.07] hover:text-zinc-100"
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="hidden sm:inline">{item.label}</span>
                    <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono text-[9px] text-zinc-300">
                      {item.shortcut}
                    </kbd>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Synchronized Gripper Side Panel */}
          <aside className="flex flex-col border-t border-white/[0.08] bg-[#111115] lg:border-l lg:border-t-0">
            {/* Panel Header */}
            <div className="space-y-2.5 border-b border-white/[0.08] px-4 py-3">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-zinc-400">
                    <Logo size={13} forceWhite />
                    <span>{t("panel.title")}</span>
                    <span className="ml-auto rounded bg-emerald/15 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-emerald">
                      {selectedMeta.contrast}
                    </span>
                  </div>
                  <div className="mt-1 truncate font-mono text-xs font-semibold text-zinc-100">
                    {selectedMeta.selector}
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[10px] text-zinc-500">
                      {selectedRect
                        ? `${Math.round(selectedRect.width)} × ${Math.round(selectedRect.height)} px`
                        : "—"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-emerald/12 px-1.5 py-0.5 font-mono text-[9.5px] font-medium text-emerald">
                      <Code2 className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">
                        &lt;{selectedMeta.component} /&gt;
                      </span>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy("selector", selectedMeta.selector)}
                  className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                  title={t("panel.copySelector")}
                  aria-label={t("panel.copySelector")}
                >
                  {copiedKey === "selector" ? (
                    <Check className="h-3.5 w-3.5 text-emerald" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {/* v2.0 3-Tab + Copy Prompt Action Row */}
              <div className="flex items-center gap-1.5">
                <div className="flex shrink-0 items-center gap-0.5 rounded-md border border-white/10 bg-[#0a0a0d] p-0.5">
                  {(
                    [
                      { id: "rebuild", label: t("panel.aiRebuild") },
                      { id: "fix", label: t("panel.aiFix") },
                      { id: "spec", label: t("panel.aiSpec") },
                    ] as Array<{ id: AiMode; label: string }>
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAiMode(item.id)}
                      className={cn(
                        "cursor-pointer rounded px-1.5 py-0.5 text-[10px] font-medium whitespace-nowrap transition-colors",
                        aiMode === item.id
                          ? "bg-white/15 font-semibold text-white"
                          : "text-zinc-500 hover:text-zinc-200"
                      )}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const isZh = locale === "zh";
                    const title = isZh
                      ? aiMode === "fix"
                        ? "## UI 元素排查与修复上下文（由 Gripper 提取）"
                        : aiMode === "spec"
                          ? "## UI 组件设计规范（由 Gripper 提取）"
                          : "## UI 组件复刻上下文（由 Gripper 提取）"
                      : aiMode === "fix"
                        ? "## UI Element Debug / Fix Context (via Gripper)"
                        : aiMode === "spec"
                          ? "## UI Component Design Specification (via Gripper)"
                          : "## UI Component Context for AI Implementation (via Gripper)";
                    const prompt = [
                      title,
                      "",
                      `- Selector: \`${selectedMeta.selector}\``,
                      `- Component: \`<${selectedMeta.component} />\` (\`${selectedMeta.sourceFile}\`)`,
                      `- WCAG Contrast: \`${selectedMeta.contrast}\``,
                      `- Tailwind: \`${selectedMeta.tailwind}\``,
                    ].join("\n");
                    handleCopy("ai-prompt", prompt);
                  }}
                  className={cn(
                    "inline-flex h-6 flex-1 cursor-pointer items-center justify-center gap-1 rounded-md px-2 text-[10.5px] font-semibold whitespace-nowrap transition-opacity hover:opacity-90",
                    copiedKey === "ai-prompt"
                      ? "bg-emerald text-white"
                      : "bg-zinc-100 text-zinc-950"
                  )}
                >
                  {copiedKey === "ai-prompt" ? (
                    <Check className="h-3 w-3 shrink-0" />
                  ) : (
                    <Sparkles className="h-3 w-3 shrink-0" />
                  )}
                  <span>
                    {copiedKey === "ai-prompt"
                      ? t("panel.promptCopied")
                      : t("panel.copyPrompt")}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto p-4 text-xs">
              {/* Box Model */}
              <div>
                <div className="mb-2 flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
                  <ChevronDown className="h-3 w-3 text-zinc-500" />
                  <span>{t("panel.boxModel")}</span>
                </div>
                <div className="rounded-lg border border-dashed border-margin-amber/60 bg-margin-amber/10 p-2 font-mono text-[9px] text-margin-amber">
                  <div className="mb-1 flex justify-between px-1">
                    <span className="italic opacity-80">margin</span>
                    <span>{selectedMeta.margin[0]}</span>
                    <span />
                  </div>
                  <div className="mx-2 rounded border border-yellow-500/60 bg-yellow-500/10 p-1.5 text-yellow-400">
                    <div className="mx-1 rounded border border-dashed border-emerald/60 bg-emerald/10 p-1.5 text-emerald">
                      <div className="mb-1 flex justify-between text-[9px]">
                        <span className="italic opacity-80">padding</span>
                        <span>{selectedMeta.padding[0]}</span>
                        <span />
                      </div>
                      <div className="flex items-center justify-between gap-1">
                        <span>{selectedMeta.padding[3]}</span>
                        <div className="flex-1 rounded border border-dashed border-inspect/70 bg-inspect/20 py-1.5 text-center text-[10px] font-semibold text-inspect">
                          {selectedRect
                            ? `${Math.round(selectedRect.width)} × ${Math.round(selectedRect.height)}`
                            : "320 × 44"}
                        </div>
                        <span>{selectedMeta.padding[1]}</span>
                      </div>
                      <div className="mt-1 text-center">{selectedMeta.padding[2]}</div>
                    </div>
                  </div>
                  <div className="mt-1 text-center">{selectedMeta.margin[2]}</div>
                </div>
              </div>

              {/* CSS & Tailwind Properties */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
                    <ChevronDown className="h-3 w-3 text-zinc-500" />
                    <span>{t("panel.css")}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <div className="flex rounded-md border border-white/10 bg-[#0a0a0d] p-0.5">
                      {(["css", "tailwind"] as StyleView[]).map((view) => (
                        <button
                          key={view}
                          type="button"
                          onClick={() => setStyleView(view)}
                          className={cn(
                            "cursor-pointer rounded px-1.5 py-0.5 font-mono text-[9px] font-medium uppercase transition-colors",
                            styleView === view
                              ? "bg-white/15 text-white"
                              : "text-zinc-500 hover:text-zinc-300"
                          )}
                        >
                          {view === "tailwind" ? "TW" : "CSS"}
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          styleView,
                          styleView === "tailwind" ? selectedMeta.tailwind : cssString
                        )
                      }
                      className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-zinc-400 transition-colors hover:bg-white/10 hover:text-white"
                    >
                      {copiedKey === styleView ? (
                        <>
                          <Check className="h-3 w-3 text-emerald" />
                          <span className="text-emerald">{t("panel.copied")}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          <span>
                            {styleView === "tailwind"
                              ? t("panel.copyTailwind")
                              : t("panel.copyCss")}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {styleView === "tailwind" ? (
                  <div className="rounded-lg border border-white/[0.06] bg-[#0a0a0d] p-2.5 font-mono text-[10.5px] leading-relaxed text-sky-300">
                    {selectedMeta.tailwind}
                  </div>
                ) : (
                  <div className="rounded-lg border border-white/[0.06] bg-[#0a0a0d] p-2.5 font-mono text-[10.5px] leading-relaxed">
                    {Object.entries(selectedMeta.css).map(([prop, val], idx) => (
                      <div key={prop} className="flex gap-2">
                        <span className="w-3.5 shrink-0 select-none text-right text-zinc-600">
                          {idx + 1}
                        </span>
                        <span className="break-all">
                          <span className="text-sky-400">{prop}</span>
                          <span className="text-zinc-500">: </span>
                          <span className="text-amber-300">{val}</span>
                          <span className="text-zinc-500">;</span>
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Colors */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[11px] font-semibold text-zinc-300">
                    <ChevronDown className="h-3 w-3 text-zinc-500" />
                    <span>{t("panel.colors")}</span>
                  </div>
                  <div className="flex rounded-md border border-white/10 bg-[#0a0a0d] p-0.5">
                    {(["HEX", "RGB", "OKLCH"] as ColorFormat[]).map((fmt) => (
                      <button
                        key={fmt}
                        type="button"
                        onClick={() => setColorFormat(fmt)}
                        className={cn(
                          "cursor-pointer rounded px-1.5 py-0.5 font-mono text-[9px] font-medium transition-colors",
                          colorFormat === fmt
                            ? "bg-white/15 text-white"
                            : "text-zinc-500 hover:text-zinc-300"
                        )}
                      >
                        {fmt}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {selectedMeta.colors.map((c) => {
                    const val =
                      colorFormat === "RGB"
                        ? c.rgb
                        : colorFormat === "OKLCH"
                          ? c.oklch
                          : c.hex;
                    const key = `color-${c.hex}-${colorFormat}`;
                    return (
                      <button
                        key={c.hex + c.label}
                        type="button"
                        onClick={() => handleCopy(key, val)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.04] px-2 py-1 font-mono text-[10px] text-zinc-200 transition-colors hover:border-white/25 hover:bg-white/[0.08]"
                      >
                        <span
                          className="h-3 w-3 rounded-xs border border-white/25"
                          style={{ backgroundColor: c.hex }}
                        />
                        <span>{copiedKey === key ? t("panel.copied") : val}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography Specimen */}
              <div className="rounded-lg border border-white/[0.06] bg-white/[0.025] p-2.5">
                <div className="flex items-center justify-between text-[10px] text-zinc-400">
                  <span className="font-medium text-zinc-200">
                    {selectedMeta.typography.font}
                  </span>
                  <span className="font-mono">
                    {selectedMeta.typography.size} / {selectedMeta.typography.weight}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between">
                  <span
                    className="text-base text-zinc-100"
                    style={{ fontWeight: Number(selectedMeta.typography.weight) || 500 }}
                  >
                    {t("panel.typeSample")}
                  </span>
                  <span className="font-mono text-[10px] text-zinc-500">
                    LH {selectedMeta.typography.lineHeight}
                  </span>
                </div>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
