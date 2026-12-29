import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(self)",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=31536000; includeSubDomains; preload",
  },
  { key: "X-DNS-Prefetch-Control", value: "on" },
  {
    key: "Content-Security-Policy",
    value: [
      "default-src 'self'",
      "base-uri 'self'",
      "object-src 'none'",
      "frame-ancestors 'self'",
      "form-action 'self' https://checkout.paystack.com https://www.paypal.com https://www.sandbox.paypal.com https://checkout.flutterwave.com",
      "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://www.google-analytics.com https://va.vercel-scripts.com",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://uhkmgirkogzmnkkidcgm.supabase.co https://gvnzclkohtdsmvnxlndk.supabase.co https://www.google-analytics.com https://www.googletagmanager.com",
      "font-src 'self' data:",
      "connect-src 'self' https://uhkmgirkogzmnkkidcgm.supabase.co https://gvnzclkohtdsmvnxlndk.supabase.co https://www.google-analytics.com https://www.googletagmanager.com https://va.vercel-scripts.com https://api.paystack.co https://api.paypal.com https://api-m.paypal.com https://api.flutterwave.com",
      "frame-src 'self' https://checkout.paystack.com https://js.paystack.co https://www.paypal.com https://www.sandbox.paypal.com https://checkout.flutterwave.com",
    ].join("; "),
  },
];

const nextConfig: NextConfig = {
  // Admin media uploads (Server Actions) — 10MB body limit.
  // On Next.js 16 this lives under experimental.
  experimental: {
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
  images: {
    // Free tier: 5,000 Image Optimization transformations/month.
    // Serve originals from Supabase / public — never hit Vercel's optimizer.
    unoptimized: true,
    loader: "custom",
    loaderFile: "./src/lib/image-loader.ts",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "uhkmgirkogzmnkkidcgm.supabase.co",
        pathname: "/storage/v1/object/public/**",
      },
    ],
  },
  async redirects() {
    return [
      { source: "/editorial-policy", destination: "/editorial-standards", permanent: true },
      { source: "/corrections", destination: "/corrections-and-fact-checking", permanent: true },
      { source: "/fact-checking", destination: "/corrections-and-fact-checking", permanent: true },
      { source: "/privacy", destination: "/privacy-policy", permanent: true },
      { source: "/subscribe", destination: "/premium", permanent: true },
      { source: "/latest/:slug", destination: "/article/:slug", permanent: true },
      { source: "/africa", destination: "/regions/africa", permanent: true },
    ];
  },
  async rewrites() {
    return [
      // Friendly URL for Google Search Console / Publisher Center
      { source: "/news-sitemap.xml", destination: "/news-sitemap" },
      // Common RSS paths used by readers and aggregators
      { source: "/rss.xml", destination: "/rss" },
      { source: "/feed.xml", destination: "/rss" },
      { source: "/feed", destination: "/rss" },
      {
        source: "/storage/v1/object/public/:path*",
        destination:
          "https://uhkmgirkogzmnkkidcgm.supabase.co/storage/v1/object/public/:path*",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      // Fingerprinted/static public images — safe to cache long in browsers.
      {
        source: "/images/(.*)",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=31536000, immutable",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: securityHeaders,
      },
    ];
  },
};

export default nextConfig;
