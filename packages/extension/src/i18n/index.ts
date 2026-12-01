/**
 * 国际化配置（EN / 简体中文）
 * 所有按钮与徽章文案经过双语等宽校验，确保窄侧边栏与悬浮卡下均不折行、不溢出
 */

export type Locale = 'en' | 'zh'

export interface I18nMessages {
  toolbar: {
    selectParent: string
    selectChild: string
    inspector: string
    inspectAll: string
    search: string
    eyedropper: string
    screenshot: string
    regionScreenshot: string
    fullScreenshot: string
    layoutVisualizer: string
    rulerGuides: string
    designOverlay: string
    sidepanel: string
    shortcuts: string
    pause: string
    resume: string
    minimize: string
    expand: string
    close: string
    dragHint: string
  }
  screenshot: {
    capturedBy: string
    capturedToast: string
    copyImage: string
    imageCopied: string
    downloadPng: string
    downloaded: string
    regionHint: string
    fullPageCapturing: string
    fullPageReady: string
    fullPageCancelled: string
    captureFailed: string
  }
  quickCard: {
    copyCss: string
    copyTailwind: string
    screenshot: string
    aiSectionLabel: string
    copyAi: string
    aiModeReplicate: string
    aiModeFix: string
    aiModeSpec: string
    aiModeReplicateTitle: string
    aiModeFixTitle: string
    aiModeSpecTitle: string
    aiModeReplicateDesc: string
    aiModeFixDesc: string
    aiModeSpecDesc: string
    aiPreviewHeader: string
    aiPreviewFooter: string
    aiSwitchMode: string
    aiTogglePreview: string
    copied: string
    openPanel: string
    pin: string
    unpin: string
    contrast: string
    typography: string
    spacing: string
    colors: string
    shadowTag: string
    wheelTip: string
  }
  shortcutsModal: {
    title: string
    subtitle: string
    globalToggle: string
    cycleColorFormat: string
    wheelTraverse: string
    copyForAi: string
    progressiveEsc: string
  }
  popup: {
    title: string
    subtitle: string
    status: string
    enabled: string
    disabled: string
    openSidePanel: string
    quickCard: string
    globalShortcut: string
    theme: string
    themeSystem: string
    themeLight: string
    themeDark: string
    language: string
    screenshotSettings: string
    screenshotSettingsDesc: string
    showWatermark: string
    includeTimestamp: string
    expandCaptureArea: string
    showGridOverlay: string
    learnMore: string
    version: string
    restrictedPage: string
  }
  sidepanel: {
    tabElement: string
    tabDesignSystem: string
    tabA11y: string
    noElementSelected: string
    useInspector: string
    shortcuts: string
    extensionNotEnabled: string
    clickToEnable: string
    documentTree: string
    boxModel: string
    cssProperties: string
    textContent: string
    colors: string
    typography: string
    assets: string
    copy: string
    copied: string
    copyForAi: string
    aiCopied: string
    download: string
    downloadAll: string
    downloadSelected: string
    showAll: string
    collapse: string
    selectAll: string
    deselectAll: string
    copySelected: string
    locateInPage: string
    preview: string
    copySelector: string
    selectorCopied: string
    copyAllStyles: string
    copyTailwind: string
    filterCss: string
    liveEdit: string
    resetEdits: string
    copyDiff: string
    copySvg: string
    copyJsx: string
    copyDataUri: string
    downloadPng: string
    copyBase64: string
    copyUrl: string
    textColors: string
    bgColors: string
    borderColors: string
    pickedHistory: string
    clearHistory: string
    exportCssVars: string
    contrastRatio: string
    noPreview: string
    filterAll: string
    filterImage: string
    filterVideo: string
    filterAudio: string
    noAssetsInFilter: string
    size: string
    weight: string
    lineHeight: string
    letterSpacing: string
    downloadFont: string
    copyCss: string
    fontNotFound: string
    fontLoaded: string
    fontSystem: string
    more: string
    characters: string
    paragraphs: string
    lines: string
  }
  designSystem: {
    title: string
    rescan: string
    scanning: string
    emptyTitle: string
    emptyDesc: string
    scanNow: string
    score: string
    nodesScanned: string
    gridSystem: string
    exportTitle: string
    exportTailwind: string
    exportCssVars: string
    exportJson: string
    exportAiMd: string
    downloadFile: string
    colorRoles: {
      brand: string
      surface: string
      text: string
      border: string
    }
    colorsSection: string
    typographySection: string
    radiiSection: string
    spacingSection: string
    shadowsSection: string
    lintSection: string
    lintClean: string
    lintKinds: {
      contrast: string
      nearColor: string
      outlierRadius: string
      fontCount: string
    }
    locate: string
  }
  a11y: {
    emptyTitle: string
    emptyDesc: string
    scanNow: string
    rescan: string
    scanning: string
    score: string
    nodesScanned: string
    showPins: string
    hidePins: string
    copyReport: string
    copyFixPrompt: string
    filterAll: string
    filterError: string
    filterWarning: string
    clean: string
    locate: string
    rules: {
      contrast: { title: string; hint: string }
      imgAlt: { title: string; hint: string }
      buttonName: { title: string; hint: string }
      linkName: { title: string; hint: string }
      inputLabel: { title: string; hint: string }
      headingOrder: { title: string; hint: string }
      tapTarget: { title: string; hint: string }
      docMeta: { title: string; hint: string }
    }
  }
  designOverlay: {
    title: string
    dropTitle: string
    dropHint: string
    uploadBtn: string
    modeNormal: string
    modeDiff: string
    modeSplit: string
    opacity: string
    scale: string
    fitWidth: string
    matchElement: string
    matchElementTip: string
    mockupLabel: string
    viewportLabel: string
    lock: string
    unlock: string
    scrollWithPage: string
    fixedViewport: string
    centerX: string
    reset: string
    hide: string
    show: string
    replace: string
    clear: string
    nudgeHint: string
    lockedTip: string
  }
  ruler: {
    dragHint: string
    clearGuides: string
    doubleClickTip: string
  }
  search: {
    placeholder: string
    previousResult: string
    nextResult: string
    close: string
    noMatches: string
  }
  boxModel: {
    margin: string
    border: string
    padding: string
    content: string
  }
  tips: {
    colorCopied: string
    cssCopied: string
    tailwindCopied: string
    aiContextCopied: string
    noElementSelected: string
    eyedropperHint: string
    nativeEyedropper: string
    escClearedSelection: string
  }
}

const messages: Record<Locale, I18nMessages> = {
  en: {
    toolbar: {
      selectParent: 'Select Parent',
      selectChild: 'Select Child',
      inspector: 'Inspector',
      inspectAll: 'Inspect All',
      search: 'Find Element',
      eyedropper: 'Color Picker',
      screenshot: 'Screenshot',
      regionScreenshot: 'Region Screenshot',
      fullScreenshot: 'Full-Page Capture',
      layoutVisualizer: 'Grid/Flex',
      rulerGuides: 'Ruler & Guides',
      designOverlay: 'Design Overlay',
      sidepanel: 'Side Panel',
      shortcuts: 'Shortcuts',
      pause: 'Pause',
      resume: 'Resume',
      minimize: 'Minimize',
      expand: 'Expand',
      close: 'Close',
      dragHint: 'Drag toolbar (double-click to reset)',
    },
    screenshot: {
      capturedBy: 'Captured by Gripper',
      capturedToast: 'Screenshot ready',
      copyImage: 'Copy Image',
      imageCopied: 'Copied',
      downloadPng: 'Save PNG',
      downloaded: 'Saved',
      regionHint: 'Drag to capture a region · Esc to cancel',
      fullPageCapturing: 'Capturing full page...',
      fullPageReady: 'Full-page capture ready',
      fullPageCancelled: 'Full-page capture cancelled',
      captureFailed: 'Screenshot failed on this page',
    },
    quickCard: {
      copyCss: 'CSS',
      copyTailwind: 'Tailwind',
      screenshot: 'Screenshot',
      aiSectionLabel: 'AI Prompt',
      copyAi: 'Copy Prompt',
      aiModeReplicate: 'Rebuild',
      aiModeFix: 'Fix',
      aiModeSpec: 'Spec',
      aiModeReplicateTitle: 'Rebuild UI',
      aiModeFixTitle: 'Debug & Fix',
      aiModeSpecTitle: 'Design Spec',
      aiModeReplicateDesc: 'HTML + CSS + Tailwind for 1:1 component clone',
      aiModeFixDesc: 'Source file path + Live Edit diff for local fixes',
      aiModeSpecDesc: 'Tokens, spacing & WCAG contrast only (no HTML)',
      aiPreviewHeader: 'Prompt Preview',
      aiPreviewFooter: 'Click button to copy · Shift+A anytime',
      aiSwitchMode: 'Switch prompt mode',
      aiTogglePreview: 'Preview prompt',
      copied: 'Copied',
      openPanel: 'Panel',
      pin: 'Pin card',
      unpin: 'Unpin',
      contrast: 'Contrast',
      typography: 'Type',
      spacing: 'Box',
      colors: 'Colors',
      shadowTag: 'Shadow DOM',
      wheelTip: 'Alt + Scroll to step parent/child',
    },
    shortcutsModal: {
      title: 'Keyboard Shortcuts',
      subtitle: 'Fast workflow without colliding with browser keys',
      globalToggle: 'Toggle Gripper globally',
      cycleColorFormat: 'Cycle format (Eyedropper)',
      wheelTraverse: 'Step parent / child node',
      copyForAi: 'Copy AI context prompt',
      progressiveEsc: 'Cancel mode / close Gripper',
    },
    popup: {
      title: 'Gripper',
      subtitle: 'DevTools for Designers',
      status: 'Status',
      enabled: 'Enabled',
      disabled: 'Disabled',
      openSidePanel: 'Open Side Panel',
      quickCard: 'Floating Quick Card',
      globalShortcut: 'Toggle Shortcut',
      theme: 'Theme',
      themeSystem: 'System',
      themeLight: 'Light',
      themeDark: 'Dark',
      language: 'Language',
      screenshotSettings: 'Screenshot Settings',
      screenshotSettingsDesc: 'Customize screenshot options',
      showWatermark: 'Show watermark',
      includeTimestamp: 'Include timestamp',
      expandCaptureArea: 'Expand capture area',
      showGridOverlay: 'Show grid overlay',
      learnMore: 'Official Website',
      version: 'Version',
      restrictedPage: 'Browser system page cannot be inspected',
    },
    sidepanel: {
      tabElement: 'Element',
      tabDesignSystem: 'Design',
      tabA11y: 'A11y',
      noElementSelected: 'Click an element on the page to inspect',
      useInspector: 'Use Inspector (V) or Alt + Scroll to traverse',
      shortcuts: 'V Inspect · Shift+A Prompt · S Panel · ? Help',
      extensionNotEnabled: 'Gripper is not enabled on this tab',
      clickToEnable: 'Click the Gripper icon or press Alt+Shift+G',
      documentTree: 'Document',
      boxModel: 'Box Model',
      cssProperties: 'CSS & Tailwind',
      textContent: 'Text Content',
      colors: 'Colors',
      typography: 'Typography',
      assets: 'Assets',
      copy: 'Copy',
      copied: 'Copied',
      copyForAi: 'Copy Prompt',
      aiCopied: 'Copied',
      download: 'Download',
      downloadAll: 'Download All',
      downloadSelected: 'Download Selected',
      showAll: 'Show all',
      collapse: 'Collapse',
      selectAll: 'Select All',
      deselectAll: 'Deselect',
      copySelected: 'Copy Selected',
      locateInPage: 'Locate',
      preview: 'Preview',
      copySelector: 'Copy Selector',
      selectorCopied: 'Copied',
      copyAllStyles: 'Copy CSS',
      copyTailwind: 'Copy Tailwind',
      filterCss: 'Filter properties...',
      liveEdit: 'Live Edit',
      resetEdits: 'Reset',
      copyDiff: 'Copy Diff',
      copySvg: 'Copy SVG',
      copyJsx: 'Copy JSX',
      copyDataUri: 'Data URI',
      downloadPng: 'PNG',
      copyBase64: 'Copy Base64',
      copyUrl: 'Copy URL',
      textColors: 'Text',
      bgColors: 'Background',
      borderColors: 'Border',
      pickedHistory: 'Picked History',
      clearHistory: 'Clear',
      exportCssVars: 'CSS Vars',
      contrastRatio: 'WCAG Contrast',
      noPreview: 'No preview',
      filterAll: 'All',
      filterImage: 'Image',
      filterVideo: 'Video',
      filterAudio: 'Audio',
      noAssetsInFilter: 'No assets in this category',
      size: 'Size',
      weight: 'Weight',
      lineHeight: 'Line Height',
      letterSpacing: 'Tracking',
      downloadFont: 'Download Font',
      copyCss: 'Copy CSS',
      fontNotFound: 'Font file URL unavailable',
      fontLoaded: 'Loaded',
      fontSystem: 'System',
      more: 'more',
      characters: 'chars',
      paragraphs: 'paragraphs',
      lines: 'lines',
    },
    designSystem: {
      title: 'Page Design System',
      rescan: 'Rescan',
      scanning: 'Scanning...',
      emptyTitle: 'Extract Full-Page Design System',
      emptyDesc: 'Analyze colors, typography scale, radii, spacing, and run Design Lint in one click.',
      scanNow: 'Scan Page',
      score: 'Consistency',
      nodesScanned: 'nodes',
      gridSystem: 'Grid',
      exportTitle: 'Export Tokens',
      exportTailwind: 'Tailwind v4',
      exportCssVars: 'CSS Vars',
      exportJson: 'W3C JSON',
      exportAiMd: 'DESIGN.md',
      downloadFile: 'Save',
      colorRoles: {
        brand: 'Brand & Accent',
        surface: 'Surfaces',
        text: 'Text & Ink',
        border: 'Borders',
      },
      colorsSection: 'Color Palette',
      typographySection: 'Typography Scale',
      radiiSection: 'Border Radii',
      spacingSection: 'Spacing Scale',
      shadowsSection: 'Elevation & Shadows',
      lintSection: 'Design Lint',
      lintClean: 'No consistency issues detected on this page.',
      lintKinds: {
        contrast: 'Low Contrast (WCAG AA)',
        nearColor: 'Near-Duplicate Color',
        outlierRadius: 'Off-Scale Radius',
        fontCount: 'Multiple Font Families',
      },
      locate: 'Locate',
    },
    a11y: {
      emptyTitle: 'One-Click Accessibility Audit',
      emptyDesc: 'Scan WCAG 2.1/2.2 contrast, alt text, ARIA labels, headings, and tap targets.',
      scanNow: 'Run A11y Audit',
      rescan: 'Rescan',
      scanning: 'Auditing...',
      score: 'A11y Score',
      nodesScanned: 'nodes',
      showPins: 'Show Pins',
      hidePins: 'Hide Pins',
      copyReport: 'Report',
      copyFixPrompt: 'AI Fix',
      filterAll: 'All',
      filterError: 'Errors',
      filterWarning: 'Warnings',
      clean: 'No automated WCAG issues detected on this page.',
      locate: 'Locate',
      rules: {
        contrast: {
          title: 'Low Text Contrast',
          hint: 'Increase contrast to ≥ 4.5:1 (or ≥ 3:1 for large text).',
        },
        imgAlt: {
          title: 'Image Missing Alt',
          hint: 'Add descriptive alt text or alt="" for decorative images.',
        },
        buttonName: {
          title: 'Unlabeled Button',
          hint: 'Add visible label or aria-label for icon-only buttons.',
        },
        linkName: {
          title: 'Empty Link Name',
          hint: 'Provide descriptive link text or aria-label.',
        },
        inputLabel: {
          title: 'Unlabeled Form Control',
          hint: 'Associate a <label for> or add aria-label to the input.',
        },
        headingOrder: {
          title: 'Heading Level Skip',
          hint: 'Keep sequential heading levels (h1 → h2 → h3) without skips.',
        },
        tapTarget: {
          title: 'Small Click Target',
          hint: 'Ensure interactive controls are at least 24×24px (WCAG 2.2).',
        },
        docMeta: {
          title: 'Document / Focus Structure',
          hint: 'Set <html lang>, include a <main> landmark, and avoid positive tabindex.',
        },
      },
    },
    designOverlay: {
      title: 'Design Overlay',
      dropTitle: 'Paste or Drop Mockup',
      dropHint: 'Cmd/Ctrl+V from Figma, or drop PNG / JPG / SVG',
      uploadBtn: 'Choose Image',
      modeNormal: 'Normal',
      modeDiff: 'Diff',
      modeSplit: 'Split',
      opacity: 'Opacity',
      scale: 'Scale',
      fitWidth: 'Fit View',
      matchElement: 'Match El',
      matchElementTip: 'Snap overlay position & width to selected element',
      mockupLabel: 'Mockup',
      viewportLabel: 'Viewport',
      lock: 'Lock',
      unlock: 'Unlock',
      scrollWithPage: 'Scroll',
      fixedViewport: 'Fixed',
      centerX: 'Center',
      reset: 'Reset',
      hide: 'Hide',
      show: 'Show',
      replace: 'Replace',
      clear: 'Clear',
      nudgeHint: 'Arrows: 1px nudge · Shift+Arrows: 10px',
      lockedTip: 'Locked (click-through active)',
    },
    ruler: {
      dragHint: 'Drag from rulers to pull guides',
      clearGuides: 'Clear guides',
      doubleClickTip: 'Double-click guide to remove',
    },
    search: {
      placeholder: 'Selector, tag, .class or #id',
      previousResult: 'Previous',
      nextResult: 'Next',
      close: 'Close',
      noMatches: '0 matches',
    },
    boxModel: {
      margin: 'Margin',
      border: 'Border',
      padding: 'Padding',
      content: 'Content',
    },
    tips: {
      colorCopied: 'Copied',
      cssCopied: 'CSS copied',
      tailwindCopied: 'Tailwind copied',
      aiContextCopied: 'AI Prompt copied',
      noElementSelected: 'Select an element first',
      eyedropperHint: 'Click to pick · Tab/Space switch format · Esc exit',
      nativeEyedropper: 'System Picker',
      escClearedSelection: 'Selection cleared (Esc again to close)',
    },
  },
  zh: {
    toolbar: {
      selectParent: '选择父级',
      selectChild: '选择子级',
      inspector: '元素审查',
      inspectAll: '全量透视',
      search: '查找元素',
      eyedropper: '吸管取色',
      screenshot: '元素截图',
      regionScreenshot: '框选截图',
      fullScreenshot: '整页长截图',
      layoutVisualizer: '布局透视',
      rulerGuides: '标尺参考线',
      designOverlay: '设计稿叠图',
      sidepanel: '侧边栏',
      shortcuts: '快捷键',
      pause: '暂停',
      resume: '恢复',
      minimize: '最小化',
      expand: '展开',
      close: '关闭',
      dragHint: '拖拽移动（双击复位）',
    },
    screenshot: {
      capturedBy: '由 Gripper 截取',
      capturedToast: '截图已生成',
      copyImage: '复制图片',
      imageCopied: '已复制',
      downloadPng: '保存 PNG',
      downloaded: '已保存',
      regionHint: '拖拽框选截图区域 · Esc 取消',
      fullPageCapturing: '正在滚动拼接长截图...',
      fullPageReady: '整页长截图已生成',
      fullPageCancelled: '已取消长截图',
      captureFailed: '当前页面截图失败，请稍后重试',
    },
    quickCard: {
      copyCss: 'CSS',
      copyTailwind: 'Tailwind',
      screenshot: '元素截图',
      aiSectionLabel: 'AI 提示词',
      copyAi: '复制 Prompt',
      aiModeReplicate: '复刻',
      aiModeFix: '修复',
      aiModeSpec: '规范',
      aiModeReplicateTitle: '复刻组件',
      aiModeFixTitle: '定位修复',
      aiModeSpecTitle: '设计规范',
      aiModeReplicateDesc: '含精简 HTML 与样式，适合 1:1 还原参考 UI',
      aiModeFixDesc: '附源码路径与实时微调 Diff，适合改本地项目',
      aiModeSpecDesc: '仅尺寸、色板、字体与对比度，不含 HTML',
      aiPreviewHeader: '即将复制的 Prompt',
      aiPreviewFooter: '点击左侧按钮复制，或按 Shift+A',
      aiSwitchMode: '切换提示词模式',
      aiTogglePreview: '预览提示词内容',
      copied: '已复制',
      openPanel: '侧边栏',
      pin: '固定卡片',
      unpin: '取消固定',
      contrast: '对比度',
      typography: '排版',
      spacing: '间距',
      colors: '色彩',
      shadowTag: 'Shadow DOM',
      wheelTip: 'Alt + 滚轮快速切换父/子层级',
    },
    shortcutsModal: {
      title: '键盘快捷键一览',
      subtitle: '纯键盘高效走查，不冲突系统组合键',
      globalToggle: '全局一键开关 Gripper',
      cycleColorFormat: '吸管下切换色值格式',
      wheelTraverse: '丝滑切换父/子层级',
      copyForAi: '复制 AI 编程上下文',
      progressiveEsc: '渐进取消模式 / 退出',
    },
    popup: {
      title: 'Gripper',
      subtitle: '开发设计审查工具',
      status: '当前标签页',
      enabled: '已启用',
      disabled: '未启用',
      openSidePanel: '打开侧边栏面板',
      quickCard: '元素悬浮速查卡',
      globalShortcut: '全局唤醒快捷键',
      theme: '主题外观',
      themeSystem: '跟随系统',
      themeLight: '浅色模式',
      themeDark: '深色模式',
      language: '界面语言',
      screenshotSettings: '截图偏好设置',
      screenshotSettingsDesc: '自定义截图选项',
      showWatermark: '显示品牌水印',
      includeTimestamp: '包含时间戳',
      expandCaptureArea: '扩展截图留白',
      showGridOverlay: '保留测距标注层',
      learnMore: '访问官网',
      version: '版本',
      restrictedPage: '浏览器内置/受限页面不支持审查',
    },
    sidepanel: {
      tabElement: '元素',
      tabDesignSystem: '设计',
      tabA11y: '无障碍',
      noElementSelected: '点击页面任意元素查看详细样式',
      useInspector: '使用审查器 (V) 或 Alt + 滚轮穿梭层级',
      shortcuts: 'V 审查 · Shift+A 提示词 · S 侧边栏 · ? 帮助',
      extensionNotEnabled: '当前页面尚未启用 Gripper',
      clickToEnable: '点击扩展图标或按 Alt+Shift+G 快速启用',
      documentTree: '文档层级',
      boxModel: '盒模型',
      cssProperties: 'CSS 与 Tailwind',
      textContent: '文本内容',
      colors: '色彩体系',
      typography: '排版样式',
      assets: '页面资源',
      copy: '复制',
      copied: '已复制',
      copyForAi: '复制 Prompt',
      aiCopied: '已复制',
      download: '下载',
      downloadAll: '打包下载',
      downloadSelected: '下载选中',
      showAll: '展开全部',
      collapse: '收起',
      selectAll: '全选',
      deselectAll: '取消全选',
      copySelected: '复制选中',
      locateInPage: '页面定位',
      preview: '预览',
      copySelector: '复制选择器',
      selectorCopied: '已复制',
      copyAllStyles: '复制 CSS',
      copyTailwind: '复制 Tailwind',
      filterCss: '筛选属性...',
      liveEdit: '实时微调',
      resetEdits: '重置',
      copyDiff: '复制改动',
      copySvg: '复制 SVG',
      copyJsx: '复制 JSX',
      copyDataUri: 'Data URI',
      downloadPng: '导出 PNG',
      copyBase64: '复制 Base64',
      copyUrl: '复制链接',
      textColors: '文字色',
      bgColors: '背景色',
      borderColors: '边框色',
      pickedHistory: '吸管历史色板',
      clearHistory: '清空',
      exportCssVars: '导出变量',
      contrastRatio: 'WCAG 对比度',
      noPreview: '无法预览',
      filterAll: '全部',
      filterImage: '图片',
      filterVideo: '视频',
      filterAudio: '音频',
      noAssetsInFilter: '此分类下无资源',
      size: '字号',
      weight: '字重',
      lineHeight: '行高',
      letterSpacing: '字间距',
      downloadFont: '下载字体',
      copyCss: '复制 CSS',
      fontNotFound: '无法获取字体地址',
      fontLoaded: '已加载',
      fontSystem: '系统字体',
      more: '项',
      characters: '字符',
      paragraphs: '段落',
      lines: '行',
    },
    designSystem: {
      title: '整站设计规范',
      rescan: '重新扫描',
      scanning: '扫描中...',
      emptyTitle: '一键提取全站 Design System',
      emptyDesc: '自动汇总页面色板、字号阶梯、圆角、间距，并执行设计一致性体检。',
      scanNow: '立即扫描',
      score: '一致性评分',
      nodesScanned: '个节点',
      gridSystem: '栅格',
      exportTitle: '导出设计 Token',
      exportTailwind: 'Tailwind v4',
      exportCssVars: 'CSS 变量',
      exportJson: 'W3C JSON',
      exportAiMd: 'DESIGN.md',
      downloadFile: '下载',
      colorRoles: {
        brand: '品牌与强调色',
        surface: '表面与背景',
        text: '文字色系',
        border: '边框分割线',
      },
      colorsSection: '色彩体系',
      typographySection: '字体与字号阶梯',
      radiiSection: '圆角规范',
      spacingSection: '间距规律',
      shadowsSection: '阴影层级',
      lintSection: '一致性体检',
      lintClean: '当前页面设计规范一致性良好，未检测到明显异常。',
      lintKinds: {
        contrast: '文本对比度不足 (AA)',
        nearColor: '疑似近似色冗余',
        outlierRadius: '非标准异常圆角',
        fontCount: '字体族数量偏多',
      },
      locate: '定位',
    },
    a11y: {
      emptyTitle: '一键无障碍体检 (A11y)',
      emptyDesc: '自动扫描对比度、图片 Alt、图标按钮标签、表单关联、标题层级与触控热区。',
      scanNow: '开始体检',
      rescan: '重新体检',
      scanning: '检测中...',
      score: '无障碍评分',
      nodesScanned: '个节点',
      showPins: '页内标注',
      hidePins: '隐藏标注',
      copyReport: '复制报告',
      copyFixPrompt: 'AI 修复',
      filterAll: '全部',
      filterError: '错误',
      filterWarning: '警告',
      clean: '当前页面未检测到明显的 WCAG 2.1/2.2 无障碍问题。',
      locate: '定位',
      rules: {
        contrast: {
          title: '文本对比度不足',
          hint: '正文对比度需 ≥ 4.5:1，大字号（≥24px）需 ≥ 3:1。',
        },
        imgAlt: {
          title: '图片缺失 alt 描述',
          hint: '补充语义化 alt 文本；纯装饰图请显式设置 alt=""。',
        },
        buttonName: {
          title: '按钮缺失可访问名称',
          hint: '纯图标按钮请补充 aria-label 或隐藏文本标签。',
        },
        linkName: {
          title: '链接缺失可访问名称',
          hint: '为 <a> 补充可读文本或 aria-label。',
        },
        inputLabel: {
          title: '表单控件未关联 Label',
          hint: '使用 <label for> 关联或添加 aria-label。',
        },
        headingOrder: {
          title: '标题层级跳级',
          hint: '保持 H1 → H2 → H3 顺序递进，避免跨级跳跃。',
        },
        tapTarget: {
          title: '点击热区过小',
          hint: '建议交互按钮/链接尺寸不小于 24×24px（WCAG 2.2）。',
        },
        docMeta: {
          title: '文档语言 / 焦点结构',
          hint: '设置 <html lang>、补充 <main> 地标，避免正值 tabindex。',
        },
      },
    },
    designOverlay: {
      title: '设计稿叠图比对',
      dropTitle: '粘贴或拖入设计稿',
      dropHint: 'Figma 复制后直接 Cmd/Ctrl+V，或拖入 PNG / JPG / SVG',
      uploadBtn: '选择图片',
      modeNormal: '正常',
      modeDiff: '差值',
      modeSplit: '卷帘',
      opacity: '不透明度',
      scale: '缩放',
      fitWidth: '适配视口',
      matchElement: '贴合元素',
      matchElementTip: '按当前选中元素的位置与宽度自动对齐缩放',
      mockupLabel: '设计稿',
      viewportLabel: '视口',
      lock: '锁定穿透',
      unlock: '解除锁定',
      scrollWithPage: '随页滚动',
      fixedViewport: '固定视口',
      centerX: '居中',
      reset: '复位',
      hide: '隐藏',
      show: '显示',
      replace: '换图',
      clear: '清除',
      nudgeHint: '方向键 1px 微调 · Shift+方向键 10px',
      lockedTip: '已锁定（鼠标可穿透操作原网页）',
    },
    ruler: {
      dragHint: '从标尺拖出参考线',
      clearGuides: '清空参考线',
      doubleClickTip: '双击参考线删除',
    },
    search: {
      placeholder: '输入选择器、标签、.类名 或 #ID',
      previousResult: '上一个',
      nextResult: '下一个',
      close: '关闭',
      noMatches: '无匹配',
    },
    boxModel: {
      margin: '外边距',
      border: '边框',
      padding: '内边距',
      content: '内容区',
    },
    tips: {
      colorCopied: '已复制',
      cssCopied: '已复制 CSS',
      tailwindCopied: '已复制 Tailwind',
      aiContextCopied: '已复制 AI 提示词',
      noElementSelected: '请先选中一个元素',
      eyedropperHint: '点击取色 · Tab/空格 切格式 · Esc 退出',
      nativeEyedropper: '系统吸管',
      escClearedSelection: '已取消选中（再按 Esc 关闭）',
    },
  },
}

export function detectLocale(): Locale {
  if (typeof navigator === 'undefined') return 'en'
  const lang = navigator.language || document.documentElement?.lang || 'en'
  return lang.startsWith('zh') ? 'zh' : 'en'
}

export function getMessages(locale: Locale): I18nMessages {
  return messages[locale] || messages.en
}
