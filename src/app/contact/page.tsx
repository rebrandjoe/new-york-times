import type { Metadata } from "next";
import { SocialFollow } from "@/components/SocialFollow";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact The Mmwa Health Network",
  description:
    "Contact The Mmwa Health Network newsroom for news tips, story proposals, research findings, corrections, media enquiries and professional partnerships.",
  alternates: { canonical: "/contact" },
  openGraph: {
    title: "Contact The Mmwa Health Network",
    description:
      "Contact the newsroom for news tips, story proposals, corrections, media enquiries and professional partnerships.",
    url: "/contact",
  },
};

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Contact</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Contact The Mmwa Health Network
      </h1>

      <section className="mt-10 space-y-5 text-base leading-relaxed text-gray-secondary-light sm:text-lg">
        <h2 className="font-serif text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
          Contact the newsroom
        </h2>
        <p>
          The Mmwa Health Network welcomes news tips, story proposals, research findings and
          information on developments in health and healthcare.
        </p>
        <p>
          This page is also the point of contact for corrections, media enquiries, editorial
          correspondence and professional partnerships.
        </p>
        <p>
          Whether you are a researcher, healthcare professional, public health institution,
          journalist or member of the public, you can use the details below to reach the
          publication.
        </p>
      </section>

      <section className="mt-12" aria-labelledby="editorial-enquiries">
        <h2
          id="editorial-enquiries"
          className="font-serif text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
        >
          Editorial and general enquiries
        </h2>

        <div className="mt-6 border-y border-charcoal divide-y divide-charcoal">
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

        <p className="mt-6 text-sm leading-relaxed text-gray-muted sm:text-base">
          For story submissions and news tips, please include relevant details, supporting
          information and any available sources. For corrections, identify the published article
          and the information requiring review.
        </p>
      </section>

      <section className="mt-14" aria-labelledby="contact-form-heading">
        <h2
          id="contact-form-heading"
          className="font-serif text-2xl font-extrabold tracking-tight text-white sm:text-3xl"
        >
          Send an enquiry
        </h2>
        <p className="mt-3 text-base leading-relaxed text-gray-secondary-light">
          Use the form below to contact The Mmwa Health Network. Please select the subject that
          best describes your enquiry and provide sufficient detail for the editorial team to
          assess and respond.
        </p>
        <div className="mt-8 border-t border-charcoal pt-8">
          <ContactForm />
        </div>
      </section>

      <section className="mt-16 border-t border-charcoal pt-10">
        <SocialFollow
          iconSize="sm"
          title="Connect with The Mmwa Health Network"
          description="Follow our social media channels for the latest health news, reporting and updates from Kenya, Africa and around the world."
        />
      </section>
    </div>
  );
}
