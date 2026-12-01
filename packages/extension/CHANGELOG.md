# @gripper/extension

## 2.0.0

### Major Changes

- **Zero Idle Footprint (On-Demand Dynamic Injection)**: Removed static `<all_urls>` `content_scripts` injection and switched to `chrome.scripting.executeScript` on demand. Idle tabs now incur 0 KB script injection, 0 DOM nodes, and 0 memory overhead; restricted browser pages show a clear localized notice in Popup.
- **Copy for AI & Framework Source Locator (`Shift+A`)**: Added MAIN-world zero-intrusion framework bridge (`React`, `Vue`, `Svelte`, `Astro`) detecting component stacks and dev source file/line numbers. Added 3-mode AI prompt generator (`Rebuild` / `Fix` / `Spec`) with live hover Markdown preview, token count estimation, Live Edit CSS diff merging, and full EN/ZH output parity.
- **Full-Page Design System Extractor & Design Lint**: Added dedicated `Design` Side Panel tab extracting semantic color roles, typography scale, border radii, spacing grid, and shadows, with consistency scoring, page locate, and 4 export formats (`Tailwind v4`, `CSS Vars`, `W3C JSON`, bilingual `DESIGN.md`).
- **Figma Design Overlay (`Shift+D`)**: Added pixel-accurate mockup comparison supporting `Cmd/Ctrl+V` paste, drag/drop, and upload; Normal, native `mix-blend-mode: difference`, and viewport-aligned Split wipe; free `10%–250%` scaling, editable `%` & `W(px)`, corner drag resize, `Fit View` & `Match Selected Element`, 1px/10px arrow nudging, click-through lock, and jump-free Scroll/Fixed toggle.
- **Pixel Rulers & Draggable Guides (`Shift+M`)**: Added zero-rerender Retina canvas rulers, draggable horizontal/vertical guides with 8px `Shift` grid & 4px element-edge snapping, and automatic adjacent guide distance badges.
- **One-Click Accessibility Audit (`A11y`)**: Added dedicated `A11y` Side Panel tab running 8 automated WCAG 2.1/2.2 checks across Light & open Shadow DOM, clickable on-page `#1 #2` severity pins, element locate, and localized single-issue AI fix prompts & Markdown reports.
- **Full-Page & Region Capture (`C` / `Shift+C` / `Shift+S`)**: Added Retina `@2x` element & region capture plus full-page scrolling capture supporting SPA internal scroll containers and 3-layer fixed header/footer deduplication (DOM + overlap stepping + pixel edge band cropping).
- **Core v2.0 Refinements**: Open Shadow DOM deep inspection, `Alt+Scroll` parent/child traversal with hover-pausable Breadcrumb HUD, 60fps Canvas Eyedropper with `HEX / RGB / HSL / OKLCH / Tailwind` & history, Floating Quick Inspector Card, Live Style Edit, real Webfont detection & download, SVG-to-JSX/PNG export, cross-browser Firefox 128+ support, and 91% package size reduction (`3.2 MB → 0.28 MB`).

## 1.0.4

### Patch Changes

- c259860: Update extension settings synchronization logic to prevent infinite loops; improve state management in response to storage changes

## 1.0.3

### Patch Changes

- 24258a4: Added packaging script
- 6816f3a: Refactor Firefox manifest data collection permissions; remove deprecated configuration and clarify data handling
- 6b60476: Remove deprecated 'scripting' permission from Chromium and Firefox manifests; update test mocks accordingly
- 524ac10: Implement dynamic version display in popup and side panel; update build script to include packaging step
- 603fff1: Fix Firefox manifest configuration

## 1.0.2

### Patch Changes

- Fix review feature bugs, update to see more jump links
- Initial version 1.0.1 release with Changesets integration
