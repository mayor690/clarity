import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { DM_Sans, Space_Grotesk } from "next/font/google";
import "./globals.css";
import { ToastProvider } from "@/components/toast";
import { WalletProvider } from "@/components/wallet-provider";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { MobileNav } from "@/components/mobile-nav";
import { WalletNotice } from "@/components/wallet-notice";
import { AmbientBg } from "@/components/ambient-bg";
import { Tour } from "@/components/tour";
import { siteUrl } from "@/lib/config";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Space_Grotesk({ subsets: ["latin"], variable: "--font-display-face", display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: { default: "Clarity — Prediction markets, made clear", template: "%s · Clarity" },
  description: "Simple, transparent binary prediction markets on Gno.land. Every rule is readable on-chain.",
  openGraph: { siteName: "Clarity", type: "website", title: "Clarity: Call it. Own the outcome.", description: "Prediction markets on Gno.land. Winners split the pool, no fees, and a refund guarantee." },
  twitter: { card: "summary_large_image", title: "Clarity: Call it. Own the outcome.", description: "Prediction markets on Gno.land. Winners split the pool, no fees, and a refund guarantee." },
};

export const viewport: Viewport = {
  themeColor: [{ media: "(prefers-color-scheme: light)", color: "#f6f7fa" }, { media: "(prefers-color-scheme: dark)", color: "#0a0c10" }],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${display.variable}`} suppressHydrationWarning>
      <head>
        {/* Apply a saved theme before first paint to avoid a flash. */}
        <script dangerouslySetInnerHTML={{ __html: `try{var t=localStorage.getItem("clarity:theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}` }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-accent focus:px-4 focus:py-2 focus:text-accent-ink">
          Skip to content
        </a>
        <AmbientBg />
        <WalletProvider>
          <ToastProvider>
            <SiteHeader />
            <WalletNotice />
            <main id="main" className="mx-auto max-w-6xl px-4 pb-8 pt-8 sm:px-6 md:pt-12">{children}</main>
            <SiteFooter />
            <MobileNav />
            <Tour />
          </ToastProvider>
        </WalletProvider>
      </body>
    </html>
  );
}
