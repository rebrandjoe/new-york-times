import type { Metadata } from "next";
import Link from "next/link";
import { SITE_NAME } from "@/lib/seo/constants";

export const metadata: Metadata = {
  title: "Editorial Standards",
  description:
    "The Mmwa Health Network editorial standards — accuracy, evidence, transparency, independence and accountability in health journalism.",
  openGraph: {
    title: "Editorial Standards — The Mmwa Health Network",
    description:
      "Accuracy, evidence, transparency, independence and accountability in health journalism.",
  },
};

export default function EditorialStandardsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Policy</p>
      <h1 className="mt-2 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Editorial Standards
      </h1>
      <p className="mt-6 text-base leading-relaxed text-gray-secondary-light">
        At The Mmwa Health Network, I treat accuracy, context and accountability as editorial responsibilities,
        not optional extras. Health information affects real decisions. These standards describe how I work.
      </p>

      <section className="mt-12 space-y-8 text-base leading-relaxed text-gray-secondary-light">
        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Accuracy and evidence</h2>
          <p className="mt-3">
            Claims about health, medicine and science are checked against primary sources where possible:
            peer-reviewed literature, official guidance, clinical trial registries, and statements from
            named experts. Secondary reporting is used carefully and attributed.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Context over hype</h2>
          <p className="mt-3">
            Preliminary findings, small studies and industry-funded research are labelled as such.
            Absolute risk, study design limitations and conflicts of interest are stated when they matter
            to interpretation.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Independence</h2>
          <p className="mt-3">
            Editorial decisions are not for sale. Sponsored or partner content, if any, is clearly labelled.
            I do not accept payment to alter coverage of health products, services or policies.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Corrections</h2>
          <p className="mt-3">
            Factual errors are corrected promptly and transparently. See the{" "}
            <Link href="/corrections-and-fact-checking" className="text-accent underline-offset-2 hover:underline">
              Corrections &amp; Fact-Checking
            </Link>{" "}
            page for how to report an error.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-bold text-white">Medical disclaimer</h2>
          <p className="mt-3">
            Content is for information and journalism, not personal medical advice. Readers should consult
            qualified clinicians for individual care. Full details are on the{" "}
            <Link href="/medical-disclaimer" className="text-accent underline-offset-2 hover:underline">
              Medical Disclaimer
            </Link>{" "}
            page.
          </p>
        </div>

        <div>
          <h2 className="font-serif text-2xl font-bold text-white">AI and tools</h2>
          <p className="mt-3">
            How artificial intelligence is used in research and production is described in the{" "}
            <Link href="/ai-policy" className="text-accent underline-offset-2 hover:underline">
              AI Policy
            </Link>
            . Human editorial responsibility remains with {SITE_NAME}.
          </p>
        </div>

        <div>
          <p className="mt-6 border-t border-charcoal pt-8 text-sm text-gray-muted">
            These standards guide how I work at The Mmwa Health Network. They are commitments I strive to uphold in
            every piece of reporting published here.
          </p>
        </div>
      </section>
    </div>
  );
}
