import type { Metadata } from "next";
import { AboutHero } from "@/components/about/AboutHero";
import { WhoIAm } from "@/components/about/WhoIAm";
import { WhyItMatters } from "@/components/about/WhyItMatters";
import { AboutContactCta } from "@/components/about/AboutContactCta";

export const metadata: Metadata = {
  title: "About The Mmwa Health Network",
  description:
    "Joseph Mmwa is a Kenyan health journalist and the founder and editor of The Mmwa Health Network, a Kenyan health news publication covering Kenya, Africa and the world.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About The Mmwa Health Network | The Mmwa Health Network",
    description:
      "Joseph Mmwa is a Kenyan health journalist and the founder and editor of The Mmwa Health Network.",
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <WhoIAm />
      <WhyItMatters />
      <AboutContactCta />
    </>
  );
}
