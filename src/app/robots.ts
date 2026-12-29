import type { MetadataRoute } from "next";

const SITE_URL = "https://josephmmwa.com";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/account",
          "/preview",
          "/preview/",
          "/api",
          "/api/",
          "/admin-portal",
          "/admin-portal/",
          "/research",
          "/research/",
          "/sign-in",
          "/sign-up",
          "/reset-password",
        ],
      },
      {
        userAgent: "Googlebot",
        allow: "/",
        disallow: [
          "/admin",
          "/admin/",
          "/account",
          "/preview",
          "/preview/",
          "/api",
          "/api/",
          "/admin-portal",
          "/admin-portal/",
          "/research",
          "/research/",
          "/sign-in",
          "/sign-up",
          "/reset-password",
        ],
      },
      {
        userAgent: "Googlebot-News",
        allow: "/",
      },
    ],
    sitemap: [`${SITE_URL}/sitemap.xml`, `${SITE_URL}/news-sitemap.xml`],
    host: SITE_URL,
  };
}
