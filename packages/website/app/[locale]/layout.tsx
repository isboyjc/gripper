import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { ThemeProvider } from "next-themes";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://gripper.isboyjc.com";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const isZh = locale === "zh";

  const title = isZh
    ? "Gripper - 面向设计师、前端与 AI 编程的浏览器审查利器"
    : "Gripper - Precision DevTools for Designers, Frontend & AI Coding";
  const description = isZh
    ? "Figma 级红线测距、Copy for AI 框架源码定位、全站 Design System 提取、Figma 叠图与像素标尺、WCAG 无障碍体检与整页长截图——按需注入零负担。"
    : "Inspect, verify, and ship pixel-perfect UI in your browser. Redline spacing, Copy for AI with React/Vue/Svelte source paths, full-page Design System & WCAG A11y audit, Figma overlay, pixel rulers, and full-page capture.";

  return {
    metadataBase: new URL(baseUrl),
    title: {
      default: title,
      template: `%s | Gripper`,
    },
    description,
    keywords: isZh
      ? [
          "浏览器扩展",
          "开发工具",
          "设计师工具",
          "元素检查器",
          "红线测量",
          "Copy for AI",
          "Design System 提取",
          "Figma 叠图比对",
          "无障碍体检 A11y",
          "整页长截图",
          "Tailwind CSS",
          "Chrome扩展",
          "Firefox扩展",
          "Edge扩展",
        ]
      : [
          "browser extension",
          "devtools",
          "designer tools",
          "element inspector",
          "redline spacing",
          "copy for ai",
          "design system extractor",
          "figma design overlay",
          "accessibility audit",
          "full page screenshot",
          "tailwind css inspector",
          "chrome extension",
          "firefox extension",
          "edge extension",
        ],
    authors: [{ name: "isboyjc", url: "https://github.com/isboyjc" }],
    creator: "isboyjc",
    publisher: "isboyjc",
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        "max-video-preview": -1,
        "max-image-preview": "large",
        "max-snippet": -1,
      },
    },
    icons: {
      icon: [
        { url: "/favicon.ico", sizes: "any" },
        { url: "/icons/icon.png", type: "image/png", sizes: "512x512" },
      ],
      shortcut: "/favicon.ico",
      apple: { url: "/icons/icon.png", sizes: "512x512", type: "image/png" },
    },
    openGraph: {
      type: "website",
      locale: locale === "zh" ? "zh_CN" : "en_US",
      url: `${baseUrl}/${locale}`,
      siteName: "Gripper",
      title,
      description,
      images: [
        {
          url: "/screenshots/inspector-demo.png",
          width: 1280,
          height: 800,
          alt: title,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      creator: "@isboyjc",
      images: ["/screenshots/inspector-demo.png"],
    },
    alternates: {
      canonical: `/${locale}`,
      languages: {
        en: "/en",
        zh: "/zh",
        "x-default": "/",
      },
    },
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }

  const messages = await getMessages();

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#fbfbfc" media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content="#09090b" media="(prefers-color-scheme: dark)" />
      </head>
      <body className="min-h-screen bg-background text-foreground antialiased">
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <NextIntlClientProvider messages={messages}>
            {children}
          </NextIntlClientProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
