import type { Metadata } from "next";
import Link from "next/link";
import { SocialFollow } from "@/components/SocialFollow";

export const metadata: Metadata = {
  title: "Advertise with The Mmwa Health Network",
  description:
    "Advertising and partnership opportunities with The Mmwa Health Network — reach audiences interested in health, medicine and public health across Kenya, Africa and the world.",
  alternates: { canonical: "/advertise" },
  openGraph: {
    title: "Advertise with The Mmwa Health Network",
    description:
      "Advertising and partnership opportunities with The Mmwa Health Network — reach audiences interested in health, medicine and public health.",
    url: "/advertise",
  },
};

const body = "text-base leading-relaxed text-gray-secondary-light sm:text-lg";
const h2 = "font-serif text-2xl font-extrabold tracking-tight text-white sm:text-3xl";

const reasons = [
  {
    title: "An established digital audience",
    text: "Reach audiences across multiple digital platforms, extending your organisation's visibility beyond a single channel.",
  },
  {
    title: "A specialised health audience",
    text: "Connect with audiences interested in medical discoveries, healthcare innovation, pharmaceuticals, vaccines, diseases, research and public health.",
  },
  {
    title: "Reach across Kenya, Africa and beyond",
    text: "Communicate with audiences following health developments locally, regionally and internationally through a publication with a global health news focus.",
  },
  {
    title: "Relevant brand visibility",
    text: "Position your organisation, products, services or initiatives alongside health journalism that informs audiences about important medical and public health developments.",
  },
] as const;

const opportunities = [
  {
    title: "Digital advertising",
    text: "Advertising placements on josephmmwa.com, subject to availability.",
  },
  {
    title: "Sponsored campaigns",
    text: "Clearly disclosed sponsored communications designed around your campaign objectives.",
  },
  {
    title: "Public health awareness",
    text: "Campaigns supporting health education, disease prevention and public health initiatives.",
  },
  {
    title: "Research and innovation communication",
    text: "Opportunities to increase awareness of medical research, healthcare technologies and scientific developments.",
  },
  {
    title: "Strategic partnerships",
    text: "Tailored digital communication collaborations for organisations seeking to engage health-focused audiences.",
  },
] as const;

export default function AdvertisePage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Advertise</p>
      <h1 className="mt-3 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        Advertise with The Mmwa Health Network
      </h1>

      <div className={`mt-8 space-y-5 ${body}`}>
        <p>
          Are you a brand or organisation seeking to reach audiences interested in health, medicine
          and public health?
        </p>
        <p>
          The Mmwa Health Network offers advertising and partnership opportunities for organisations
          looking to connect with a growing digital audience across Kenya, Africa and around the
          world.
        </p>
        <p>
          With a combined following of over 180,000 across our digital platforms, we provide
          opportunities to increase visibility, raise awareness and communicate with audiences
          interested in healthcare, medical research, pharmaceuticals, health technology and public
          health.
        </p>
      </div>

      <section className="mt-14 border-t border-charcoal pt-10">
        <h2 className={h2}>About The Mmwa Health Network</h2>
        <div className={`mt-5 space-y-4 ${body}`}>
          <p>
            The Mmwa Health Network is an independent health news publication covering the
            developments shaping healthcare, medical research and public health in Kenya, Africa and
            around the world.
          </p>
          <p>
            Our reporting connects important health developments with the people, institutions and
            communities they affect. From medical discoveries and healthcare innovation to public
            health challenges and policy developments, we bring health stories into focus for
            audiences across borders.
          </p>
          <p>
            This editorial focus provides a relevant platform for organisations seeking to communicate
            with audiences interested in health, medicine and scientific progress.
          </p>
        </div>
        <Link
          href="/about"
          className="focus-ring mt-6 inline-flex items-center gap-1.5 text-sm font-bold uppercase tracking-wider text-accent transition-colors hover:text-white"
        >
          Full about
          <span aria-hidden="true">→</span>
        </Link>
      </section>

      <section className="mt-14 border-t border-charcoal pt-10">
        <h2 className={h2}>Why advertise with The Mmwa Health Network?</h2>
        <ul className="mt-8 space-y-8">
          {reasons.map((item) => (
            <li key={item.title}>
              <h3 className="font-serif text-xl font-bold text-white">{item.title}</h3>
              <p className={`mt-2 ${body}`}>{item.text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-14 border-t border-charcoal pt-10">
        <h2 className={h2}>Advertising and partnership opportunities</h2>
        <p className={`mt-5 ${body}`}>
          The Mmwa Health Network offers opportunities for organisations working across healthcare,
          pharmaceuticals, biotechnology, medical technology, research and public health.
        </p>
        <ul className="mt-8 space-y-6">
          {opportunities.map((item) => (
            <li key={item.title} className="border-l-2 border-accent/40 pl-4">
              <h3 className="font-semibold text-offwhite">{item.title}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-secondary-light sm:text-base">
                {item.text}
              </p>
            </li>
          ))}
        </ul>
        <p className={`mt-8 ${body}`}>
          Each opportunity can be discussed according to your objectives, target audience, preferred
          platforms, campaign duration and budget.
        </p>
      </section>

      <section className="mt-14 border-t border-charcoal pt-10">
        <h2 className={h2}>Our commitment to editorial integrity</h2>
        <div className={`mt-5 space-y-4 ${body}`}>
          <p>
            Advertising and commercial partnerships are handled separately from independent editorial
            decisions. Sponsored content and paid promotions are identified transparently where
            applicable. Commercial partnerships do not guarantee favourable news coverage or influence
            independent reporting.
          </p>
          <p>
            All proposed collaborations are subject to relevance, suitability and editorial standards.
          </p>
        </div>
      </section>

      <section className="mt-14 border-t border-charcoal pt-10">
        <h2 className={h2}>Let&apos;s work together</h2>
        <div className={`mt-5 space-y-4 ${body}`}>
          <p>
            Whether you are promoting a healthcare product, launching a campaign, raising awareness of
            a public health initiative or communicating a medical innovation, The Mmwa Health Network
            offers opportunities to connect your message with audiences interested in health and
            medicine.
          </p>
          <p className="font-semibold text-offwhite">Are you ready to reach your audience?</p>
        </div>
        <Link
          href="/contact"
          className="focus-ring mt-8 inline-flex items-center border border-accent bg-accent px-5 py-2.5 text-sm font-bold uppercase tracking-wider text-black transition-colors hover:bg-transparent hover:text-accent"
        >
          Enquire About Advertising &amp; Partnerships
        </Link>
      </section>

      <section id="follow" className="mt-16 scroll-mt-24 border-t border-charcoal pt-10">
        <SocialFollow
          iconSize="sm"
          title="Connect with The Mmwa Health Network on social media"
          description="(click to visit)"
        />
      </section>
    </div>
  );
}
