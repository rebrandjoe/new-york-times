import Link from "next/link";
import { SocialFollow } from "@/components/SocialFollow";

export function AboutContactCta() {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-14 sm:px-6 lg:px-8 lg:py-16">
      <div className="mx-auto max-w-3xl space-y-12">
        <div>
          <h2 className="font-serif text-2xl font-extrabold text-white sm:text-3xl">
            Have Something to Share?
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-secondary-light sm:text-lg">
            If you are a reader, researcher, healthcare professional, institution or organisation with
            health information worth investigating, a research finding to share, a story tip, a
            correction or a professional enquiry, I welcome hearing from you.
          </p>
          <p className="mt-4 text-base leading-relaxed text-gray-secondary-light sm:text-lg">
            Relevant information, expert perspectives and firsthand accounts can help identify
            important stories and improve public understanding of health and medicine.
          </p>
          <Link
            href="/contact"
            className="focus-ring mt-6 inline-flex items-center border border-accent bg-accent px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-transparent hover:text-accent"
          >
            Contact The Mmwa Health Network
          </Link>
          <p className="mt-3 text-sm text-gray-muted">
            Share a tip, suggest a story or discuss a professional enquiry.
          </p>
        </div>

        <div className="border-t border-charcoal pt-10">
          <h2 className="font-serif text-2xl font-extrabold text-white sm:text-3xl">
            Advertise with The Mmwa Health Network
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-secondary-light sm:text-lg">
            Reach audiences engaged with the stories shaping health and medicine through digital
            advertising, sponsored campaigns and strategic partnerships.
          </p>
          <Link
            href="/advertise"
            className="focus-ring mt-6 inline-flex items-center text-sm font-bold uppercase tracking-wider text-accent transition-colors hover:text-white"
          >
            Advertise with The Mmwa Health Network →
          </Link>
        </div>

        <div className="border-t border-charcoal pt-10 text-center">
          <p className="mb-4 text-sm font-semibold text-offwhite">
            Connect with The Mmwa Health Network on social media
          </p>
          <p className="mb-4 text-xs text-gray-muted">(click to visit)</p>
          <SocialFollow align="center" iconSize="md" />
          <p className="mt-4 font-serif text-lg font-bold text-white">The Mmwa Health Network</p>
          <p className="mt-1 font-sans text-sm text-gray-muted">
            <span className="text-offwhite">If it&apos;s health,</span>{" "}
            <span className="text-accent">it&apos;s here</span>
          </p>
        </div>
      </div>
    </section>
  );
}
