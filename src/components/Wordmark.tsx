import Image from "next/image";
import Link from "next/link";
import { normalizeMediaUrl } from "@/lib/media-url";

export const SUPABASE_LOGO_URL = normalizeMediaUrl(
  "https://uhkmgirkogzmnkkidcgm.supabase.co/storage/v1/object/public/logo/WhatsApp%20Image%202026-09-13%20at%2014.28.22%20(1).jpeg"
);

/** Circular logo mark only — used in header on /about and beside the About hero name. */
export function LogoMark({
  size = 36,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <span
      className={`relative shrink-0 overflow-hidden rounded-full border border-charcoal bg-black ${className}`}
      style={{ width: size, height: size }}
    >
      <Image
        src={SUPABASE_LOGO_URL}
        alt="The Mmwa Health Network Logo"
        fill
        className="object-cover"
        sizes={`${size}px`}
      />
    </span>
  );
}

export function LogoMarkLink({
  size = 40,
  className = "",
}: {
  size?: number;
  className?: string;
}) {
  return (
    <Link href="/" className={`focus-ring inline-flex ${className}`} aria-label="The Mmwa Health Network home">
      <LogoMark size={size} />
    </Link>
  );
}

/** Two-line publication wordmark: "THE MMWA" / "HEALTH NETWORK". */
export function PublicationName({
  className = "",
  align = "left",
}: {
  className?: string;
  align?: "left" | "right";
}) {
  return (
    <span
      className={`inline-flex flex-col font-serif font-extrabold tracking-tight leading-[1.05] ${align === "right" ? "items-end text-right" : "items-start text-left"} ${className}`}
    >
      <span className="text-white">THE MMWA</span>
      <span className="text-accent">HEALTH NETWORK</span>
    </span>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-3 font-serif font-extrabold tracking-tight ${className}`}>
      <LogoMark size={36} />
      <PublicationName />
    </span>
  );
}

export function Tagline({ className = "" }: { className?: string }) {
  return (
    <p className={`font-sans ${className}`}>
      <span className="text-offwhite">If it's health,</span>{" "}
      <span className="text-accent">it's here</span>
    </p>
  );
}

export function WordmarkLink({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className="focus-ring inline-block">
      <Wordmark className={className} />
    </Link>
  );
}

/** Logo left + two-line name right-aligned — used in the main header brand row. */
export function HeaderBrand({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`focus-ring inline-flex items-center gap-3 ${className}`} aria-label="The Mmwa Health Network home">
      <LogoMark size={40} />
      <PublicationName className="text-lg sm:text-xl" />
    </Link>
  );
}
