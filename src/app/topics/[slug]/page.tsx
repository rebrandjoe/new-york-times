import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { healthTopics } from "@/lib/mock-data";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const topic = healthTopics.find((t) => t.slug === slug);
  if (!topic) return { title: "Topic" };
  return {
    title: topic.name,
    description: `Health and medical news on ${topic.name}, reported by The Mmwa Health Network.`,
  };
}

export default async function TopicPage({ params }: Props) {
  const { slug } = await params;
  const topic = healthTopics.find((t) => t.slug === slug);
  if (!topic) notFound();

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-accent">Topic</p>
      <h1 className="mt-2 font-serif text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
        {topic.name}
      </h1>
      <p className="mt-4 max-w-2xl text-base text-gray-secondary-light">
        Coverage of {topic.name} from The Mmwa Health Network.
      </p>
    </div>
  );
}
