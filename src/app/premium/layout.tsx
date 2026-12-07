import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Premium",
  description:
    "Support independent health journalism from The Mmwa Health Network. Premium membership unlocks full access to in-depth reporting.",
  alternates: { canonical: "/premium" },
};

export default function PremiumLayout({ children }: { children: React.ReactNode }) {
  return children;
}
