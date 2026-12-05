import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CategoryArchive } from "@/components/category/CategoryArchive";
import { majorRegions } from "@/lib/nav";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const region = majorRegions.find((r) => r.slug === slug);
  if (!region) return { title: "Region" };

  return {
    title: `${region.name} | The Mmwa Health Bureau`,
    description: `Health and medical news from ${region.name}, reported by The Mmwa Health Bureau.`,
    alternates: { canonical: `/regions/${region.slug}` },
  };
}

export default async function RegionPage({ params }: Props) {
  const { slug } = await params;
  const region = majorRegions.find((r) => r.slug === slug);
  if (!region) notFound();

  return (
    <CategoryArchive categorySlug={region.slug} categoryName={region.name} />
  );
}
