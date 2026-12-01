# Gripper - DevTools for Designers

<p align="center">
  <img src="packages/extension/public/icons/logo.svg" width="80" height="80" alt="Gripper Logo">
</p>

<p align="center">
  <strong>A powerful browser extension designed for developers and designers</strong>
</p>

<p align="center">
  Inspect elements, pick colors, analyze typography, capture screenshots, and export assets with ease
</p>

<p align="center">
  <a href="#features">Features</a> •
  <a href="#installation">Installation</a> •
  <a href="#usage">Usage</a> •
  <a href="#keyboard-shortcuts">Shortcuts</a> •
  <a href="#development">Development</a>
</p>

---

## ✨ Features (v2.0)

| Feature | Description |
|---------|-------------|
| 🤖 **Copy for AI + Framework Locator** | Detect React / Vue / Svelte / Astro component stacks & dev source paths; copy localized `Rebuild / Fix / Spec` Markdown prompts (`Shift+A`) with live preview & Live Edit CSS diffs |
| 🎨 **Full-Page Design System & Lint** | Extract color roles, typography scale, radii, spacing & shadows; run consistency checks and export to `Tailwind v4`, `CSS Vars`, `W3C JSON`, or `DESIGN.md` |
| 🖼️ **Figma Design Overlay** | Paste (`Cmd/Ctrl+V`) or drop mockups for Normal / Difference / Split pixel comparison with `10%–250%` responsive scaling, `Fit View`, `Match Element`, 1px nudging & click-through lock (`Shift+D`) |
| 📏 **Pixel Rulers & Draggable Guides** | Retina canvas rulers with `Shift` 8px grid & 4px element-edge snapping plus adjacent guide distance pills (`Shift+M`) |
| ♿ **One-Click A11y Audit** | 8 automated WCAG 2.1/2.2 checks across Light & open Shadow DOM, clickable `#1 #2` page pins, and single-issue AI fix prompts |
| 📸 **Element, Region & Full-Page Capture** | `@2x` Retina element (`C`), custom region (`Shift+C`), and full-page scroll stitching (`Shift+S`) with SPA container support & 3-layer fixed header/footer deduplication |
| 🎯 **Redline Inspector & Shadow DOM** | Live sibling & parent-child redlines, Floating Quick Card, `Alt+Scroll` breadcrumb traversal, and open Shadow DOM piercing (`V`) |
| 💧 **60fps Canvas Eyedropper** | 21×21 pixel loupe with `Tab/Space` format cycling (`HEX`, `RGB`, `HSL`, `OKLCH`, `Tailwind`), color history & native system picker (`I`) |
| 📐 **Grid / Flex, X-Ray & Live Edit** | Visualize CSS Grid/Flex tracks (`G`), X-Ray all spacing (`A`), deep element search (`F`), and live inline style editing with diff export |
| 📦 **Real Fonts & Smart Asset ZIP** | Detect real loaded Webfonts & `@font-face` downloads; export SVGs as JSX / Data URI / PNG; unwrap Next/Nuxt originals and batch-download ZIP |
| ⚡ **Zero Idle Footprint** | Dynamically injected via `chrome.scripting` only when activated — 0 KB overhead on idle tabs |
| 🌍 **Cross-Browser & Bilingual** | Native Chrome, Edge & Firefox 128+ support, Dark/Light/System themes, and full EN & 简体中文 parity |

## ⌨️ Keyboard Shortcuts

| Key | Action |
|-----|--------|
| `Alt+Shift+G` | Toggle Gripper globally on current tab |
| `V` | Toggle Inspector Mode |
| `Shift+A` | Copy AI Context Prompt (`Rebuild / Fix / Spec`) |
| `Shift+D` | Toggle Figma Design Overlay |
| `Shift+M` | Toggle Pixel Rulers & Guides |
| `I` | Color Picker (`Tab`/`Space` cycles format) |
| `C` | Element / Viewport Screenshot |
| `Shift+C` | Region Screenshot |
| `Shift+S` | Full-Page Scroll Capture |
| `G` | Grid / Flexbox Visualizer |
| `A` | X-Ray Inspect All |
| `F` | Deep Element Search |
| `S` | Open Native Side Panel (`Element / Design / A11y`) |
| `Alt+Scroll` / `↑` `↓` | Traverse Parent / Child DOM nodes |
| `P` | Pause / Resume |
| `?` | Keyboard Shortcuts Cheatsheet |
| `Esc` | Progressive Cancel / Close Gripper |

## 📦 Installation

### From Browser Store

- **Chrome Web Store**: [Install for Chrome](https://chromewebstore.google.com/detail/gripper-devtools-for-desi/agdhjedbmiogeekikhifhahgelhahbhb)
- **Microsoft Edge Add-ons**: [Install for Edge](https://microsoftedge.microsoft.com/addons/detail/gripper-devtools-for-de/pannoklocjjbimmifjanjchpbfonbkhn)
- **Firefox Add-ons (AMO)**: [Install for Firefox 128+](https://addons.mozilla.org/en-US/firefox/addon/gripper-devtools-for-designers)

### Manual Installation

1. Clone the repository:
   ```bash
   git clone https://github.com/isboyjc/gripper.git
   cd gripper
   ```

2. Install dependencies:
   ```bash
   pnpm install
   ```

3. Build the extension:
   ```bash
   pnpm build:chrome   # For Chrome
   pnpm build:firefox  # For Firefox
   pnpm build:edge     # For Edge
   ```

4. Load in browser:
   - **Chrome**: Go to `chrome://extensions/` → Enable "Developer mode" → Click "Load unpacked" → Select `packages/extension/dist`
   - **Firefox**: Go to `about:debugging` → Click "This Firefox" → Click "Load Temporary Add-on" → Select any file in `packages/extension/dist-firefox`
   - **Edge**: Go to `edge://extensions/` → Enable "Developer mode" → Click "Load unpacked" → Select `packages/extension/dist-edge`

## 🚀 Usage

1. **Activate Extension**
   - Click the Gripper icon in your browser toolbar
   - The floating toolbar will appear on the page

2. **Available Tools**
   - **Inspector** (`V`): Click elements to inspect their CSS properties and dimensions
   - **Eyedropper** (`I`): Pick colors from anywhere on the page with magnified preview
   - **Element Search** (`F`): Search and navigate elements by tag, class, or ID
   - **Inspect All** (`A`): View all elements on the page with visual overlays
   - **Screenshot**: Capture element screenshots with customizable settings
   - **Side Panel** (`S`): View detailed information in browser side panel

3. **Screenshot Settings**
   - Open popup to configure screenshot options:
     - Show/hide watermark
     - Include/exclude timestamp
     - Expand capture area
     - Show grid overlay

4. **Theme & Language**
   - Toggle between light/dark/system theme in popup
   - Switch between English and Chinese languages

5. **Close Extension**
   - Press `Esc` or click the power button in popup

## 🛠️ Development

### Tech Stack

- **React 19** - UI Framework
- **TypeScript** - Type Safety
- **Tailwind CSS v4** - Styling
- **Vite** - Build Tool
- **Zustand** - State Management
- **Lucide React** - Icons
- **Vitest** - Unit Testing
- **Framer Motion** - Animations

### Project Structure

```
gripper/
├── packages/
│   ├── extension/          # 🧩 Browser Extension
│   │   ├── src/
│   │   │   ├── background/ # Service Worker
│   │   │   ├── content/    # Content Script & UI
│   │   │   │   └── ui/
│   │   │   │       ├── Toolbar/      # Floating Toolbar
│   │   │   │       ├── Eyedropper/   # Color Picker
│   │   │   │       ├── ElementSearch/# Search Feature
│   │   │   │       └── InspectAll/   # Full Page Inspection
│   │   │   ├── popup/      # Popup UI
│   │   │   ├── sidepanel/  # Side Panel UI
│   │   │   ├── stores/     # Zustand Stores
│   │   │   ├── hooks/      # Custom Hooks
│   │   │   ├── i18n/       # Internationalization
│   │   │   └── types/      # TypeScript Types
│   │   └── public/         # Static Assets
│   │
│   └── website/            # 🌐 Official Website
│       └── src/
│
├── package.json            # Monorepo Root
└── pnpm-workspace.yaml
```

### Commands

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start extension dev (Chrome) |
| `pnpm dev:firefox` | Start extension dev (Firefox) |
| `pnpm dev:website` | Start website dev server |
| `pnpm build` | Build all browser extensions |
| `pnpm build:chrome` | Build Chrome extension |
| `pnpm build:firefox` | Build Firefox extension |
| `pnpm build:edge` | Build Edge extension |
| `pnpm build:website` | Build website |
| `pnpm test` | Run tests |
| `pnpm test:coverage` | Run tests with coverage |
| `pnpm lint` | Lint code |

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests with UI
pnpm test:ui

# Run tests with coverage
pnpm test:coverage
```

## 🌍 Internationalization

Gripper supports:
- 🇺🇸 English
- 🇨🇳 简体中文

Language is auto-detected from browser settings, or can be changed in the popup.

## 📄 License

[MIT](LICENSE)

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 👤 Author

**isboyjc**

- GitHub: [@isboyjc](https://github.com/isboyjc)

---

<p align="center">
  Made with ❤️ for designers and developers
</p>
