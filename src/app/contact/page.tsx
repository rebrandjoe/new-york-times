import type { Metadata } from "next";
import { SocialFollow } from "@/components/SocialFollow";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Contact The Mmwa Health Network for news tips, story submissions, corrections, research and media enquiries, partnerships, or other professional matters.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact | The Mmwa Health Network",
    description:
      "Contact The Mmwa Health Network for news tips, story submissions, corrections, research and media enquiries, partnerships, or other professional matters.",
    url: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      {/* Header — tight, editorial */}
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Contact</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        The Mmwa Health Network
      </h1>
      <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-secondary-light sm:text-lg">
        News tips, story submissions, corrections, research and media enquiries, partnerships and
        other professional matters. Messages are reviewed by the editorial team.
      </p>

      {/* Contact channels — minimal rows, not cards */}
      <div className="mt-10 border-y border-charcoal divide-y divide-charcoal">
        <div className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-gray-muted">
            Email
          </span>
          <a
            href="mailto:contact@josephmmwa.com"
            className="focus-ring text-base font-semibold text-accent transition-opacity hover:opacity-90 sm:text-right"
          >
            contact@josephmmwa.com
          </a>
        </div>
        <div className="flex flex-col gap-1 py-5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-8">
          <span className="text-xs font-bold uppercase tracking-[0.15em] text-gray-muted">
            Phone
          </span>
          <a
            href="tel:+254729147765"
            className="focus-ring text-base font-semibold text-accent transition-opacity hover:opacity-90 sm:text-right"
          >
            +254 729 147 765
          </a>
        </div>
      </div>

      {/* Form */}
      <section className="mt-14" aria-labelledby="contact-form-heading">
        <h2
          id="contact-form-heading"
          className="font-serif text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
        >
          Send a message
        </h2>
        <p className="mt-2 text-sm text-gray-muted">
          Complete the form below. We aim to respond to editorial enquiries promptly.
        </p>
        <div className="mt-8 border-t border-charcoal pt-8">
          <ContactForm />
        </div>
      </section>

      {/* Social — single instance */}
      <div className="mt-16 border-t border-charcoal pt-10">
        <SocialFollow iconSize="sm" />
      </div>
    </div>
  );
}
