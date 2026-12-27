import type { Metadata } from "next";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  title: "Research Desk",
};

export default function ResearchLayout({ children }: { children: React.ReactNode }) {
  return children;
}
