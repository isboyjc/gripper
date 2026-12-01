<div align="center">
  <a href="https://gripper.dev/zh">
    <img src="packages/website/public/icons/icon.png" width="84" height="84" alt="Gripper Logo" />
  </a>

  <h1>Gripper</h1>

  <p>
    <strong>面向设计师、前端工程师与 AI 编程的浏览器精密审查工作台</strong>
  </p>

  <p>
    Figma 级红线测距 · 一键复制含 React/Vue/Svelte 源码坐标的 AI 提示词 · 全站 Design System 提取 · Figma 设计稿叠图 · WCAG 无障碍体检 · 整页长截图 —— <strong>按需动态注入，闲置零内存占用</strong>。
  </p>

  <p>
    <a href="./README.md">English</a> · <strong>简体中文</strong>
  </p>

  <p>
    <a href="https://gripper.dev/zh">
      <img src="https://img.shields.io/badge/官网-gripper.dev-18181b?style=flat-square&logo=googlechrome&logoColor=white" alt="官网" />
    </a>
    <a href="https://github.com/isboyjc/gripper/releases/latest">
      <img src="https://img.shields.io/badge/最新版本-v2.0.0-3b82f6?style=flat-square" alt="最新版本 v2.0.0" />
    </a>
    <a href="https://chromewebstore.google.com/detail/gripper-devtools-for-desi/agdhjedbmiogeekikhifhahgelhahbhb">
      <img src="https://img.shields.io/badge/Chrome-应用商店-0f766e?style=flat-square&logo=googlechrome&logoColor=white" alt="Chrome 应用商店" />
    </a>
    <a href="https://microsoftedge.microsoft.com/addons/detail/gripper-devtools-for-de/pannoklocjjbimmifjanjchpbfonbkhn">
      <img src="https://img.shields.io/badge/Edge-加载项-0284c7?style=flat-square&logo=microsoftedge&logoColor=white" alt="Edge 加载项" />
    </a>
    <a href="https://addons.mozilla.org/en-US/firefox/addon/gripper-devtools-for-designers">
      <img src="https://img.shields.io/badge/Firefox-AMO%20128%2B-ea580c?style=flat-square&logo=firefoxbrowser&logoColor=white" alt="Firefox 附加组件" />
    </a>
    <a href="./LICENSE">
      <img src="https://img.shields.io/badge/开源协议-MIT-27272a?style=flat-square" alt="MIT 开源协议" />
    </a>
  </p>

  <p>
    <a href="https://gripper.dev/zh">官网与在线沙盒</a> •
    <a href="#核心能力v20">核心能力</a> •
    <a href="#快捷键一览">快捷键</a> •
    <a href="#安装方式">安装方式</a> •
    <a href="#本地开发">本地开发</a>
  </p>
</div>

---

## 实景预览

<table>
  <tr>
    <td width="50%">
      <img src="packages/website/public/screenshots/inspector-demo.png" alt="Gripper 红线审查与侧边栏" />
      <p align="center"><sub><strong>红线测距与原生侧边栏</strong> — 实时像素间距、盒模型、CSS/Tailwind 与 AI Prompt</sub></p>
    </td>
    <td width="50%">
      <img src="packages/website/public/screenshots/xray-demo.png" alt="Gripper 全量透视与资源导出" />
      <p align="center"><sub><strong>全量 X-Ray 透视与资源提取</strong> — 全局间距标注、字体卡片与批量 ZIP 导出</sub></p>
    </td>
  </tr>
</table>

> 无需安装扩展，打开官网 **[gripper.dev/zh](https://gripper.dev/zh)** 即可在交互式沙盒中直接体验核心操作。

---

## 为什么选择 Gripper v2.0？

- **按需动态注入 · 闲置零占用**：放弃传统静态 `<all_urls>` 全站注入，改为仅在你点击扩展图标或按下 `Alt+Shift+G` 时通过 `chrome.scripting` 动态注入当前标签页。**未开启时 0 KB 注入、0 DOM 节点、0 内存开销**。
- **打通视觉走查与 AI 编程全链路**：把浏览器 DOM 审查、Figma 像素级比对、全站 Design System 提取、WCAG 无障碍质检与面向 Cursor / Claude Code / Antigravity / v0 的结构化上下文融为一体。
- **100% 本地运行 · 样式零污染**：纯本地计算、零数据追踪、无任何远程代码加载；UI 通过独立 Shadow DOM 挂载，丝毫不干扰原网页样式。
- **极致轻量 · 三端原生支持**：完整打包仅 **0.28 MB**，原生支持 Chrome / Edge / Firefox 128+，界面及复制输出的 AI Prompt / `DESIGN.md` / 无障碍报告均完整支持**简体中文与英文**无缝切换。

---

## 核心能力（v2.0）

### 1. AI 编程闭环与全站设计系统

| 功能 | 快捷键 | 能力说明 |
|---|---|---|
| **Copy for AI + 框架源码定位** | `Shift+A` | 零侵入 MAIN world 桥接自动探测 **React / Vue / Svelte / Astro** 组件栈及开发态源码路径与行号。支持 **复刻 / 修复 / 规范** 三模式，悬停即在侧边实时预览着色后的 Markdown Prompt 全文与约略 Token 数，并自动融合 **Live Edit 实时微调 Diff**。 |
| **全站 Design System 提取 & Lint** | `S` → 设计 | 一键扫描整页提炼品牌/表面/文字/边框色板、字号阶梯、圆角、间距栅格与阴影；输出一致性评分并揪出近似色冗余与对比度隐患；支持导出 **Tailwind v4 `@theme`**、**CSS 变量**、**W3C JSON** 与双语 **`DESIGN.md`**。 |
| **CSS ↔ Tailwind v4 与实时微调** | `S` → 元素 | 悬浮速查卡与侧边栏均支持一键复制计算 CSS 或 Tailwind v4 类名；支持属性搜索过滤，并可在侧边栏实时微调 `padding / margin / font-size / color` 等样式后一键复制改动 Diff。 |

### 2. 视觉还原与像素级对齐

| 功能 | 快捷键 | 能力说明 |
|---|---|---|
| **Figma 设计稿像素级叠图** | `Shift+D` | Figma 复制后直接 `Cmd/Ctrl+V` 粘贴或拖入 PNG/JPG/SVG。提供 **正常**、原生 `mix-blend-mode: difference` **差值**与视口精准对齐的 **卷帘**比对；支持 **10%–250%** 自由滑块缩放、精确 `%` / 目标宽 `W(px)` 输入、右下角拖拽等比缩放、**适配视口 / 贴合选中元素**、方向键 1px/10px 微调、**锁定穿透**及无跳变 **随页滚动 / 固定视口**切换。 |
| **像素标尺与磁吸参考线** | `Shift+M` | 零 React 重渲染的 Retina `<canvas>` 顶/左侧像素标尺；拖出水平/垂直参考线，按住 `Shift` 自动 **8px 栅格吸附**，靠近选中元素边缘 **4px 磁吸**；相邻参考线实时展示间距胶囊（`↔ / ↕`），双击或拖回标尺即可删除。 |
| **红线测距与开放 Shadow DOM 穿透** | `V` / `Alt+滚轮` | 支持深入审查 Web Components 开放 **Shadow DOM** 内部节点；锁定后实时测量兄弟间距与父子内边距红线；配合 **悬浮速查卡** 与 `Alt+滚轮` 丝滑穿梭父/子层级（底部弹出可点击 **面包屑 HUD**）。 |

### 3. 无障碍体检与全场景截图

| 功能 | 快捷键 | 能力说明 |
|---|---|---|
| **一键 WCAG 无障碍体检 (A11y)** | `S` → 无障碍 | 跨 Light & Shadow DOM 自动执行 **8 项 WCAG 2.1/2.2 检测**（对比度、图片 Alt、纯图标按钮、链接文本、表单 Label、标题层级跳级、24×24px 触控热区、地标与焦点），支持页内可点击 `#1 #2` 编号标注、平滑定位及单条 **AI 修复 Prompt** / Markdown 报告导出。 |
| **元素、框选与整页滚动长截图** | `C` / `Shift+C` / `Shift+S` | Retina `@2x` 元素快照、自由拖拽框选截图及 **整页滚动自动拼接**（兼容整页文档与 SPA 内部滚动容器），内置 **DOM 穿透 + 85% 重叠步进 + 像素边缘行裁切** 三层固定顶/底栏去重与可选品牌水印。 |

### 4. 高频精密小工具

- **60fps Canvas 吸管取色（`I`）**：21×21 像素放大镜；按 `Tab` / `空格` 实时切换 **HEX / RGB / HSL / OKLCH / Tailwind**，支持持久历史色板与系统原生吸管。
- **Grid / Flexbox 透视（`G`）与全量 X-Ray（`A`）**：一键高亮页面全部 Grid 轨道、Flex 主轴与间隙，或叠加全页节点尺寸与自动间距标注。
- **深度元素搜索（`F`）**：跨 Light & Shadow DOM 按 CSS 选择器、标签、`.类名` 或 `#ID` 快速检索并平滑滚动高亮。
- **真实字体与智能资源打包**：探测页面真实已加载 Webfont 及 `@font-face` 下载地址；内联 SVG 一键复制 **SVG / JSX / Data URI / 导出 PNG**；自动还原 Next.js / Nuxt 原始高清图、过滤 `1×1` 埋点并一键打包 ZIP。

---

## 快捷键一览

所有快捷键均严格排除系统组合键（`Cmd/Ctrl+*`）并避让 Vimium 常用键位：

| 分组 | 快捷键 | 功能说明 |
|---|---|---|
| **全局唤醒** | `Alt+Shift+G` | 全局一键开启 / 关闭当前标签页的 Gripper（按需注入） |
| **审查与 AI** | `V` | 切换元素审查模式 |
| | `Shift+A` | 复制 AI 编程提示词（`复刻` / `修复` / `规范`） |
| | `Alt+滚轮` / `↑` `↓` | 丝滑切换父 / 子 DOM 节点（同步展示面包屑 HUD） |
| | `F` | 深度搜索元素（支持 Shadow DOM） |
| | `A` | 全量 X-Ray 透视 |
| | `G` | Grid / Flexbox 布局透视 |
| **视觉走查** | `Shift+D` | 设计稿叠图比对（方向键 1px 微调，`Shift+方向键` 10px） |
| | `Shift+M` | 标尺与参考线（按住 `Shift` 8px 栅格吸附） |
| | `I` | 吸管取色（`Tab` / `空格` 切换色值格式） |
| **截图捕获** | `C` | 选中元素 / 当前视口截图（`@2x` PNG） |
| | `Shift+C` | 拖拽框选区域截图 |
| | `Shift+S` | 整页滚动长截图（过程中按 `Esc` 随时中止） |
| **面板与控制** | `S` | 打开原生侧边栏（`元素` / `设计` / `无障碍`） |
| | `P` | 暂停 / 恢复审查叠加层 |
| | `?` | 呼出快捷键速查浮层 |
| | `Esc` | 渐进式退出（先关当前模式 → 再取消选中 → 最后关闭扩展） |

---

## 安装方式

### 官方浏览器应用商店（推荐）

| 浏览器 | 安装入口 | 最低版本要求 |
|---|---|---|
| **Chrome / Arc / Brave 等 Chromium 内核** | [前往 Chrome 应用商店安装](https://chromewebstore.google.com/detail/gripper-devtools-for-desi/agdhjedbmiogeekikhifhahgelhahbhb) | Chrome 116+ |
| **Microsoft Edge** | [前往 Microsoft Edge 加载项安装](https://microsoftedge.microsoft.com/addons/detail/gripper-devtools-for-de/pannoklocjjbimmifjanjchpbfonbkhn) | Edge 116+ |
| **Mozilla Firefox** | [前往 Firefox 附加组件 (AMO) 安装](https://addons.mozilla.org/en-US/firefox/addon/gripper-devtools-for-designers) | Firefox 128+ |

也可直接前往 [GitHub Releases](https://github.com/isboyjc/gripper/releases) 下载对应浏览器的预构建 `.zip` 压缩包。

### 从源码本地构建

```bash
# 1. 克隆仓库并安装依赖（Node.js >= 18，pnpm >= 8）
git clone https://github.com/isboyjc/gripper.git
cd gripper
pnpm install

# 2. 按目标浏览器构建
pnpm build:chrome    # 输出至 packages/extension/dist
pnpm build:edge      # 输出至 packages/extension/dist-edge
pnpm build:firefox   # 输出至 packages/extension/dist-firefox
```

在浏览器中加载已解压扩展：
- **Chrome**：访问 `chrome://extensions` → 开启「开发者模式」→ 点击「加载已解压的扩展程序」→ 选择 `packages/extension/dist`
- **Edge**：访问 `edge://extensions` → 开启「开发人员模式」→ 点击「加载解压缩的扩展」→ 选择 `packages/extension/dist-edge`
- **Firefox**：访问 `about:debugging#/runtime/this-firefox` → 点击「临时载入附加组件」→ 选择 `packages/extension/dist-firefox/manifest.json`

---

## 本地开发

### Monorepo 目录结构

```text
gripper/
├── packages/
│   ├── extension/                  # 跨浏览器 MV3 扩展（React 19 + Vite + Tailwind v4）
│   │   ├── src/
│   │   │   ├── background/         # Service Worker 与按需动态注入引擎
│   │   │   ├── content/            # Shadow DOM 隔离 UI（工具栏、速查卡、叠图、标尺、A11y 标注）
│   │   │   │   └── pageBridge.ts   # MAIN world 零侵入框架源码探测桥（React/Vue/Svelte/Astro）
│   │   │   ├── sidepanel/          # 三视图原生侧边栏（元素 / 设计 / 无障碍）
│   │   │   ├── popup/              # 扩展弹窗开关、主题、语言与截图偏好设置
│   │   │   ├── lib/                # DOM 分析、AI 上下文、设计系统、A11y、长截图拼接、Shadow DOM 工具
│   │   │   └── __tests__/          # 17 套 Vitest 单测（83 个核心逻辑与双语 UI 用例）
│   │   ├── scripts/                # 图标生成与三端 ZIP 打包脚本
│   │   └── releases/               # Chrome / Edge / Firefox 三端发布包
│   └── website/                    # 官方站点与在线交互沙盒（Next.js 15 + next-intl）
└── package.json                    # pnpm Workspace 根配置与 Changesets 发版脚本
```

### 常用开发命令

```bash
pnpm dev                # 开发监听构建 Chrome 扩展
pnpm dev:firefox        # 开发监听构建 Firefox 扩展
pnpm dev:edge           # 开发监听构建 Edge 扩展
pnpm dev:website        # 本地启动官网（http://localhost:3000）

pnpm test               # 运行扩展 Vitest 单元测试
pnpm lint:all           # 全仓 ESLint 检查
pnpm build              # 类型检查 + 三端构建 + ZIP 打包
pnpm build:all          # 构建扩展 + 官网
```

---

## 后续路线图

- **v2.x — 深度 AI Agent 生态规划**：规划本地 MCP Bridge 与 Agent 原生直连能力，让 AI 编程助手更深度协作页面审查与样式修复。
- 欢迎通过 [GitHub Issues](https://github.com/isboyjc/gripper/issues) 与 Pull Requests 交流建议或参与贡献。

---

## 开源协议与作者

基于 [MIT License](./LICENSE) 开源。

由 **[@isboyjc](https://github.com/isboyjc)** 匠心打造 · [官网](https://gripper.dev/zh) · [X / Twitter](https://x.com/isboyjc) · [YouTube](https://www.youtube.com/@isboyjc) · [Bilibili](https://space.bilibili.com/445033268)
