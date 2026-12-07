/**
 * Stable site-level identifiers and brand constants for structured data.
 * All schema builders must reuse these IDs so Organization / WebSite / Person
 * entities do not conflict across pages.
 */

import { normalizeMediaUrl } from "@/lib/media-url";

export const SITE_URL = "https://josephmmwa.com";
export const SITE_NAME = "The Mmwa Health Network";
export const SITE_DESCRIPTION =
  "The Mmwa Health Network — health news, medical research, public health and healthcare policy covering Kenya, Africa and the world. If it's health, it's here.";

/** Stable Schema.org entity IDs (fragment identifiers on the site origin). */
export const ORG_ID = `${SITE_URL}/#organization`;
export const WEBSITE_ID = `${SITE_URL}/#website`;
export const PERSON_ID = `${SITE_URL}/#person`;

/** Primary brand logo — served via site origin to avoid direct Supabase egress. */
export const BRAND_LOGO_URL = normalizeMediaUrl(
  "https://uhkmgirkogzmnkkidcgm.supabase.co/storage/v1/object/public/logo/WhatsApp%20Image%202026-09-13%20at%2014.28.22%20(1).jpeg"
);

/** Fallback share image when an article has no featured image. */
export const DEFAULT_SHARE_IMAGE = `${SITE_URL}/images/joseph-mmwa.jpg`;

/** Verified public social profiles for Organization.sameAs. */
export const ORGANIZATION_SAME_AS = [
  "https://www.facebook.com/share/19UtYycjr7/",
  "https://www.linkedin.com/in/joseph-mmwa-08177a2a0",
  "https://youtube.com/@josephmmwa",
  "https://x.com/Joseph_Mmwa",
  "https://www.instagram.com/mmwa_joseph",
  "https://www.tiktok.com/@mmwajoseph",
] as const;

export const DEFAULT_LANGUAGE = "en";
