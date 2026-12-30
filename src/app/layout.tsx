import type { Metadata, Viewport } from "next";
import { Playfair_Display } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SerwistProvider } from "@serwist/next/react";
import Script from "next/script";
import "./globals.css";
import { SiteChrome } from "@/components/SiteChrome";
import { InstallPrompt } from "@/components/pwa/InstallPrompt";
import { NotificationPrompt } from "@/components/pwa/NotificationPrompt";
import { getActiveTicker } from "@/lib/cms/ticker";
import { buildSiteGraph, serializeJsonLd } from "@/lib/seo/schema";
import { BRAND_LOGO_URL, SITE_DESCRIPTION, SITE_NAME, SITE_URL } from "@/lib/seo/constants";

const displaySerif = Playfair_Display({
  variable: "--brand-font-serif-display",
  subsets: ["latin"],
  weight: ["700", "800", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  title: {
    default: SITE_NAME + " — If it's health, it's here",
    template: "%s | " + SITE_NAME,
  },
  description: SITE_DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    title: SITE_NAME + " — If it's health, it's here",
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME + " — If it's health, it's here",
    description: SITE_DESCRIPTION,
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-48x48.png", sizes: "48x48", type: "image/png" },
      { url: BRAND_LOGO_URL, type: "image/jpeg" },
    ],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0A",
  width: "device-width",
  initialScale: 1,
};

const siteGraph = buildSiteGraph();

export const revalidate = 21600;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const ticker = await getActiveTicker();
  const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

  return (
    <html lang="en" className={"h-full antialiased " + displaySerif.variable}>
      <head>
        <meta name="msvalidate.01" content="247FF23E5CD84F2D25422610639BE5BF" />
        <meta name="google-adsense-account" content="ca-pub-7003579645111885" />
        <Script async src="https://www.googletagmanager.com/gtag/js?id=G-0237X6C4K5" strategy="afterInteractive" />
        <Script id="google-analytics" strategy="afterInteractive" dangerouslySetInnerHTML={{
          __html: "window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', 'G-0237X6C4K5');",
        }} />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="icon" type="image/png" sizes="48x48" href="/favicon-48x48.png" />
        <link rel="icon" href={BRAND_LOGO_URL} type="image/jpeg" />
        <link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />
        <link rel="icon" type="image/png" sizes="192x192" href="/android-chrome-192x192.png" />
        <link rel="icon" type="image/png" sizes="512x512" href="/android-chrome-512x512.png" />
        <link rel="manifest" href="/site.webmanifest" />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(siteGraph) }} />
      </head>
      <body className="min-h-full flex flex-col bg-black text-offwhite">
        <SerwistProvider swUrl="/sw.js" disable={process.env.NODE_ENV !== "production"} reloadOnOnline={false}>
          <NotificationPrompt vapidPublicKey={vapidPublicKey} />
          <SiteChrome ticker={ticker}>{children}</SiteChrome>
          <InstallPrompt />
        </SerwistProvider>
        <Analytics />
      </body>
    </html>
  );
}
