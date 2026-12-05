import type { Metadata } from "next";
import { AboutHero } from "@/components/about/AboutHero";
import { WhoIAm } from "@/components/about/WhoIAm";
import { GlobalCoverage } from "@/components/about/GlobalCoverage";
import { WhatICover } from "@/components/about/WhatICover";
import { WhyItMatters } from "@/components/about/WhyItMatters";
import { AboutContactCta } from "@/components/about/AboutContactCta";

export const metadata: Metadata = {
  title: "About Mmwa Health Media",
  description:
    "Joseph Mmwa is a Kenyan health journalist and the founder and editor of Mmwa Health Media, a Kenyan health journalism publication covering Kenya, Africa and the world.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Mmwa Health Media",
    description:
      "Joseph Mmwa is a Kenyan health journalist and the founder and editor of Mmwa Health Media, a Kenyan health journalism publication covering Kenya, Africa and the world.",
    url: "/about",
  },
};

export default function AboutPage() {
  return (
    <>
      <AboutHero />
      <WhoIAm />
      <GlobalCoverage />
      <WhatICover />
      <WhyItMatters />
      <AboutContactCta />
    </>
  );
}
