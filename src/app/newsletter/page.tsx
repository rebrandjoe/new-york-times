import type { Metadata } from "next";
import { NewsletterJump } from "./NewsletterJump";

export const metadata: Metadata = {
  title: "Newsletter",
  robots: { index: false, follow: false },
};

/** Unlisted newsletter entry point. Not linked from the public site. */
export default function NewsletterPage() {
  return <NewsletterJump />;
}
