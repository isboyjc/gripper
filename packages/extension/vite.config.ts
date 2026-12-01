import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import webExtension from 'vite-plugin-web-extension'
import path from 'path'
import { readFileSync } from 'fs'

type Browser = 'chrome' | 'firefox' | 'edge'

const browser = (process.env.BROWSER || 'chrome') as Browser

const packageJson = JSON.parse(readFileSync(path.resolve(__dirname, 'package.json'), 'utf-8'))
const version = packageJson.version || '1.0.0'

const commonManifest = {
  name: 'Gripper - DevTools for Designers',
  version,
  description:
    'DevTools for designers & devs: redlines, Copy for AI, Design System tokens, Figma overlay, pixel rulers, A11y audit & full capture.',
  icons: {
    '16': 'icons/icon-16.png',
    '32': 'icons/icon-32.png',
    '48': 'icons/icon-48.png',
    '128': 'icons/icon-128.png',
  },
  commands: {
    'toggle-gripper': {
      suggested_key: {
        default: 'Alt+Shift+G',
        mac: 'Alt+Shift+G',
      },
      description: 'Toggle Gripper on current tab',
    },
  },
}

const chromiumManifest = {
  manifest_version: 3,
  ...commonManifest,
  action: {
    default_popup: 'src/popup/index.html',
    default_icon: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
    },
    default_title: 'Gripper (Alt+Shift+G)',
  },
  background: {
    service_worker: 'src/background/index.ts',
    type: 'module' as const,
  },
  side_panel: {
    default_path: 'src/sidepanel/index.html',
  },
  permissions: ['activeTab', 'scripting', 'storage', 'sidePanel', 'downloads'],
  host_permissions: ['<all_urls>'],
  web_accessible_resources: [
    {
      resources: ['icons/*.png'],
      matches: ['<all_urls>'],
    },
  ],
}

const firefoxManifest = {
  manifest_version: 3,
  ...commonManifest,
  action: {
    default_popup: 'src/popup/index.html',
    default_icon: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
    },
    default_title: 'Gripper (Alt+Shift+G)',
  },
  background: {
    scripts: ['src/background/index.ts'],
    type: 'module' as const,
  },
  sidebar_action: {
    default_panel: 'src/sidepanel/index.html',
    default_title: 'Gripper',
    default_icon: {
      '16': 'icons/icon-16.png',
      '32': 'icons/icon-32.png',
    },
  },
  permissions: ['activeTab', 'scripting', 'storage', 'downloads'],
  host_permissions: ['<all_urls>'],
  web_accessible_resources: [
    {
      resources: ['icons/*.png'],
      matches: ['<all_urls>'],
    },
  ],
  browser_specific_settings: {
    gecko: {
      id: 'gripper@sentenceend.com',
      strict_min_version: '128.0',
      data_collection_permissions: {
        required: ['none'],
      },
    },
  },
}

function getManifest() {
  switch (browser) {
    case 'firefox':
      return firefoxManifest
    case 'edge':
    case 'chrome':
    default:
      return chromiumManifest
  }
}

function getOutDir() {
  return browser === 'chrome' ? 'dist' : `dist-${browser}`
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    webExtension({
      manifest: getManifest,
      additionalInputs: ['src/content/index.tsx', 'src/content/pageBridge.ts'],
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  build: {
    outDir: getOutDir(),
    emptyOutDir: true,
  },
  define: {
    __BROWSER__: JSON.stringify(browser),
  },
})
