<div align="center">
  <a href="https://gripper.dev">
    <img src="packages/website/public/icons/icon.png" width="84" height="84" alt="Gripper Logo" />
  </a>

  <h1>Gripper</h1>

  <p>
    <strong>Precision Browser DevTools for Designers, Frontend Engineers & AI Coding</strong>
  </p>

  <p>
    Inspect Figma-style redlines · Copy AI-ready prompts with React/Vue/Svelte source paths · Extract Design Systems · Overlay Figma mockups · Audit WCAG A11y · Capture full-page screenshots — <strong>with zero idle footprint</strong>.
  </p>

  <p>
    <strong>English</strong> · <a href="./README.zh-CN.md">简体中文</a>
  </p>

  <p>
    <a href="https://gripper.dev">
      <img src="https://img.shields.io/badge/Website-gripper.dev-18181b?style=flat-square&logo=googlechrome&logoColor=white" alt="Website" />
    </a>
    <a href="https://github.com/isboyjc/gripper/releases/latest">
      <img src="https://img.shields.io/badge/Release-v2.0.0-3b82f6?style=flat-square" alt="Release v2.0.0" />
    </a>
    <a href="https://chromewebstore.google.com/detail/gripper-devtools-for-desi/agdhjedbmiogeekikhifhahgelhahbhb">
      <img src="https://img.shields.io/badge/Chrome-Web%20Store-0f766e?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome Web Store" />
    </a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/gripper-devtools-for-de/pannoklocjjbimmifjanjchpbfonbkhn">
      <img src="https://img.shields.io/badge/Edge-Add--ons-0284c7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge Add-ons" />
    </a>
    <a href="https://addons.mozilla.org/en-US/firefox/addon/gripper-devtools-for-designers">
      <img src="https://img.shields.io/badge/Firefox-AMO%20128%2B-ea580c?style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox Add-ons" />
    </a>
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-27272a?style=flat-square" alt="MIT License" />
    </a>
  </p>

  <p>
    <a href="https://gripper.dev">Official Website & Live Sandbox</a> •
    <a href="#-capabilities-v20">Capabilities</a> •
    <a href="#-keyboard-shortcuts">Shortcuts</a> •
    <a href="#-installation">Installation</a> •
    <a href="#-development">Development</a>
  </p>
</div>

---

## Preview

<table>
  <tr>
    <td width="50%">
      <img src="packages/website/public/screenshots/inspector-demo.png" alt="Gripper Redline Inspector & Side Panel" />
      <p align="center"><sub><strong>Redline Inspector & Native Side Panel</strong> — live element spacing, Box Model, CSS/Tailwind & AI Prompt</sub></p>
    </td>
    <td width="50%">
      <img src="packages/website/public/screenshots/xray-demo.png" alt="Gripper X-Ray Mode & Asset Extractor" />
      <p align="center"><sub><strong>X-Ray Mode & Asset Extractor</strong> — global spacing overlay, typography specimens & batch ZIP export</sub></p>
    </td>
  </tr>
</table>

> Try the live interactive Gripper sandbox directly in your browser at **[gripper.dev](https://gripper.dev)**.

---

## Why Gripper v2.0?

- **Zero Idle Footprint** — Dynamically injected via `chrome.scripting` only when you activate it (`Alt+Shift+G` or toolbar click). Uninspected tabs incur **0 KB JS injection, 0 DOM nodes, and 0 memory overhead**.
- **Built for Modern Visual QA & AI Coding** — Bridges the gap between live DOM inspection, Figma pixel verification, WCAG accessibility checks, and structured context handoff to Cursor, Claude Code, Antigravity, or v0.
- **100% Local & Private** — Runs completely inside your browser with zero telemetry, zero remote code execution, and Shadow DOM style isolation so inspected sites remain untouched.
- **Tiny Cross-Browser Footprint** — Just **0.28 MB** packaged across Chrome, Edge, and Firefox 128+, with full native **English & 简体中文** parity across UI and copied outputs.

---

## Capabilities (v2.0)

### 1. AI Coding Context & Design Systems

| Feature | Shortcut | What It Does |
|---|---|---|
| **Copy for AI + Framework Locator** | `Shift+A` | Zero-intrusion MAIN-world bridge detects **React, Vue, Svelte & Astro** component stacks with dev source file & line numbers. Switch between **Rebuild / Fix / Spec** modes, inspect the live syntax-highlighted Markdown preview & token estimate on hover, and automatically bundle **Live Edit CSS diffs**. |
| **Full-Page Design System & Lint** | `S` → Design | Scans the entire page to extract semantic color roles (brand/surface/text/border), typography scale, border radii, spacing grid, and shadows. Computes a consistency score, flags near-duplicate colors or low contrast, and exports to **Tailwind v4 `@theme`**, **CSS Vars**, **W3C JSON**, or bilingual **`DESIGN.md`**. |
| **CSS ↔ Tailwind v4 & Live Edit** | `S` → Element | One-click computed CSS or Tailwind v4 utility class copy, property search filter, and inline style tweaking (`padding`, `margin`, `font-size`, `color`, etc.) with one-click CSS diff export. |

### 2. Visual QA & Pixel Alignment

| Feature | Shortcut | What It Does |
|---|---|---|
| **Figma Design Overlay** | `Shift+D` | Paste directly from Figma (`Cmd/Ctrl+V`) or drop PNG/JPG/SVG mockups. Compare with **Normal**, native `mix-blend-mode: difference`, or pixel-aligned **Split** wipe. Supports **10%–250%** free scaling, editable `%` & `W(px)`, corner drag resize, **Fit View**, **Match Selected Element**, 1px/10px arrow nudging, click-through **Lock**, and jump-free **Scroll / Fixed** toggle. |
| **Pixel Rulers & Draggable Guides** | `Shift+M` | Zero-rerender Retina `<canvas>` top & left rulers. Drag horizontal/vertical guides with `Shift` **8px grid snap** and **4px selected-element edge snap**, live adjacent guide distance pills (`↔ / ↕`), and double-click or drag-back removal. |
| **Redlines & Open Shadow DOM** | `V` / `Alt+Scroll` | Click to lock any node — including elements inside open **Shadow DOM** Web Components — measure live sibling & parent-child padding redlines, inspect via the **Floating Quick Card**, and traverse ancestors/children smoothly with `Alt+Scroll` and a clickable **Breadcrumb HUD**. |

### 3. Accessibility & Full-Page Capture

| Feature | Shortcut | What It Does |
|---|---|---|
| **One-Click WCAG A11y Audit** | `S` → A11y | Runs **8 automated WCAG 2.1/2.2 checks** (contrast, image `alt`, icon button names, link text, form labels, heading hierarchy, 24×24px tap targets, landmarks & focus) across Light & Shadow DOM. Displays clickable `#1 #2` page pins, smooth locate, single-issue **AI Fix Prompts**, and Markdown audit reports. |
| **Element, Region & Full-Page Capture** | `C` / `Shift+C` / `Shift+S` | `@2x` Retina element snapshots, custom drag region capture, and **auto-scrolling full-page stitching** (supports both window and SPA internal scroll containers) with **3-layer fixed header/footer deduplication** (DOM + 85% overlap stepping + pixel edge band cropping) and optional branded watermark. |

### 4. Precision Utilities

- **60fps Canvas Eyedropper (`I`)** — 21×21 magnified pixel loupe; press `Tab` / `Space` to cycle **HEX / RGB / HSL / OKLCH / Tailwind**, with persistent picked color history and native system `EyeDropper` support.
- **Grid / Flexbox Visualizer (`G`) & X-Ray (`A`)** — Expose CSS Grid tracks, Flexbox axes/gaps, or inspect all visible bounding boxes & spacing dimensions at once.
- **Deep Element Search (`F`)** — Query across Light & Shadow DOM by CSS selector, tag, `.class`, or `#id` with smooth scroll highlighting.
- **Real Webfont Audit & Smart Asset ZIP** — Detect actually loaded Webfonts & `@font-face` download URLs, copy inline SVGs as **SVG / JSX / Data URI / PNG**, unwrap Next.js & Nuxt original images, filter `1×1` tracking pixels, and batch-download as ZIP.

---

## Keyboard Shortcuts

Designed to stay out of the way of native browser combos (`Cmd/Ctrl+*`) and Vimium bindings:

| Group | Shortcut | Action |
|---|---|---|
| **Global** | `Alt+Shift+G` | Toggle Gripper on active tab (injects on demand) |
| **Inspect & AI** | `V` | Toggle Element Inspector |
| | `Shift+A` | Copy AI Context Prompt (`Rebuild` / `Fix` / `Spec`) |
| | `Alt+Scroll` / `↑` `↓` | Traverse Parent / Child DOM nodes (with Breadcrumb HUD) |
| | `F` | Deep Element Search (Light & Shadow DOM) |
| | `A` | X-Ray Inspect All |
| | `G` | Grid / Flexbox Visualizer |
| **Visual QA** | `Shift+D` | Toggle Figma Design Overlay (arrows nudge 1px, `Shift+Arrows` 10px) |
| | `Shift+M` | Toggle Pixel Rulers & Guides (`Shift` snaps 8px) |
| | `I` | Color Eyedropper (`Tab` / `Space` cycles format) |
| **Capture** | `C` | Element / Viewport Screenshot (`@2x` PNG) |
| | `Shift+C` | Drag Region Capture |
| | `Shift+S` | Full-Page Scroll Capture (`Esc` cancels anytime) |
| **Panel & Control** | `S` | Open Native Side Panel (`Element` / `Design` / `A11y`) |
| | `P` | Pause / Resume Inspection Overlays |
| | `?` | Open Shortcuts Cheatsheet |
| | `Esc` | Progressive Exit (active mode → clear selection → close Gripper) |

---

## Installation

### Official Browser Stores (Recommended)

| Browser | Store | Minimum Version |
|---|---|---|
| **Chrome / Arc / Brave / Chromium** | [Install from Chrome Web Store](https://chromewebstore.google.com/detail/gripper-devtools-for-desi/agdhjedbmiogeekikhifhahgelhahbhb) | Chrome 116+ |
| **Microsoft Edge** | [Install from Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/gripper-devtools-for-de/pannoklocjjbimmifjanjchpbfonbkhn) | Edge 116+ |
| **Mozilla Firefox** | [Install from Firefox Add-ons (AMO)](https://addons.mozilla.org/en-US/firefox/addon/gripper-devtools-for-designers) | Firefox 128+ |

Pre-built release zips are also attached to every [GitHub Release](https://github.com/isboyjc/gripper/releases).

### Build from Source

```bash
# 1. Clone and install dependencies (Node.js >= 18, pnpm >= 8)
git clone https://github.com/isboyjc/gripper.git
cd gripper
pnpm install

# 2. Build for your target browser
pnpm build:chrome    # -> packages/extension/dist
pnpm build:edge      # -> packages/extension/dist-edge
pnpm build:firefox   # -> packages/extension/dist-firefox
```

Load the unpacked extension in your browser:
- **Chrome**: `chrome://extensions` → Enable **Developer mode** → **Load unpacked** → select `packages/extension/dist`
- **Edge**: `edge://extensions` → Enable **Developer mode** → **Load unpacked** → select `packages/extension/dist-edge`
- **Firefox**: `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → select `packages/extension/dist-firefox/manifest.json`

---

## Development

### Monorepo Architecture

```text
gripper/
├── packages/
│   ├── extension/                  # Cross-browser MV3 Extension (React 19 + Vite + Tailwind v4)
│   │   ├── src/
│   │   │   ├── background/         # Service Worker + On-Demand Dynamic Injector
│   │   │   ├── content/            # Shadow DOM UI (Toolbar, QuickCard, DesignOverlay, Rulers, A11yOverlay)
│   │   │   │   └── pageBridge.ts   # MAIN-world zero-intrusion React/Vue/Svelte/Astro bridge
│   │   │   ├── sidepanel/          # 3-Tab Native Side Panel (Element / Design System / A11y Audit)
│   │   │   ├── popup/              # Per-tab toggle, theme, locale & screenshot preferences
│   │   │   ├── lib/                # DOM Analyzer, AI Context, Design System, A11y, Full-Page Capture, Shadow DOM
│   │   │   └── __tests__/          # 17 Vitest test suites (83 unit & bilingual UI tests)
│   │   ├── scripts/                # Icon generator & multi-browser ZIP packager
│   │   └── releases/               # Packaged Chrome / Edge / Firefox release zips
│   └── website/                    # Official website & live sandbox (Next.js 15 + next-intl)
└── package.json                    # pnpm workspace root & Changesets release scripts
```

### Common Commands

```bash
pnpm dev                # Watch-build Chrome extension
pnpm dev:firefox        # Watch-build Firefox extension
pnpm dev:edge           # Watch-build Edge extension
pnpm dev:website        # Start official website locally (http://localhost:3000)

pnpm test               # Run Vitest test suites
pnpm lint:all           # Lint extension & website
pnpm build              # Typecheck, build all 3 browsers & package release ZIPs
pnpm build:all          # Build extension + website
```

---

## Roadmap

- **v2.x — Deeper AI Agent Integration**: Planned MCP Bridge & agent-native workflows for direct live browser inspection from AI coding tools.
- Contributions, bug reports, and feature ideas are warmly welcome via [GitHub Issues](https://github.com/isboyjc/gripper/issues) and Pull Requests.

---

## License & Author

Released under the [MIT License](./LICENSE).

Crafted by **[@isboyjc](https://github.com/isboyjc)** · [Website](https://gripper.dev) · [X / Twitter](https://x.com/isboyjc) · [YouTube](https://www.youtube.com/@isboyjc) · [Bilibili](https://space.bilibili.com/445033268)
