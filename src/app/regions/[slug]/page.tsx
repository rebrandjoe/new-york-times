import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { regions } from "@/lib/mock-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const region = regions.find((r) => r.slug === slug);
  if (!region) return { title: "Region" };
  return {
    title: `${region.name} | The Mmwa Health Network`,
    description: `Health and medical news from ${region.name}, reported by The Mmwa Health Network.`,
  };
}

export default async function RegionPage({ params }: Props) {
  const { slug } = await params;
  const region = regions.find((r) => r.slug === slug);
  if (!region) notFound();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Region</p>
      <h1 className="mt-2 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        {region.name}
      </h1>
      <p className="mt-4 max-w-2xl text-base text-gray-secondary-light">
        Health reporting from {region.name}.
      </p>
    </div>
  );
}
