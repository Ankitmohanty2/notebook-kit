import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { ClientBootstrap } from "@/components/layout/client-bootstrap";
import { MobileTabBar } from "@/components/layout/mobile-nav";
import { Sidebar } from "@/components/layout/sidebar";
import { CommandPalette } from "@/components/search/command-palette";
import { Toaster } from "@/components/ui/toast";
import { SITE } from "@/config/site";
import { TOTAL_TOOLS } from "@/lib/registry";
import { getNavCategories } from "@/lib/registry/nav";
import { THEME_STORAGE_KEY } from "@/lib/storage/theme-key";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  axes: ["opsz"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name}: ${TOTAL_TOOLS} free online tools that run in your browser`,
    template: `%s | ${SITE.name}`,
  },
  description: `${SITE.tagline} Images, PDFs, data, code and files, processed on your device.`,
  applicationName: SITE.name,
  openGraph: { siteName: SITE.name, type: "website" },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eee9df" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1b1a" },
  ],
};

const themeScript = `(function(){try{var t=localStorage.getItem(${JSON.stringify(THEME_STORAGE_KEY)});if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  const nav = getNavCategories();
  return (
    <html lang="en" data-theme="light" className={inter.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <a
          href="#main"
          className="sr-only z-[70] rounded-[6px] border-2 border-ink bg-yellow px-3 py-2 font-bold text-[#111] focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
        >
          Skip to content
        </a>
        <div className="flex h-dvh overflow-hidden">
          <Sidebar categories={nav} />
          <div className="flex min-w-0 flex-1 flex-col">{children}</div>
        </div>
        <MobileTabBar categories={nav} />
        <CommandPalette />
        <Toaster />
        <ClientBootstrap />
      </body>
    </html>
  );
}
