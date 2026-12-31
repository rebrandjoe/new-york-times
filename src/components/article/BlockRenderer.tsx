import Image from "next/image";
import type { ContentBlock } from "@/lib/cms/blocks";
import { renderInlineMarkup } from "@/lib/cms/inline-markup";
import type { ArticleSource } from "@/lib/cms/types";

export function BlockRenderer({
  blocks,
  sources,
}: {
  blocks: ContentBlock[];
  /** When provided, source publication/author names in body text become subtle links. */
  sources?: ArticleSource[];
}) {
  return (
    <div className="article-body space-y-0">
      {blocks.map((block, i) => (
        <Block key={i} block={block} sources={sources} />
      ))}
    </div>
  );
}

function ParagraphBody({ text, sources }: { text: string; sources?: ArticleSource[] }) {
  // Soft line breaks (Shift+Enter) stored as \n → <br />
  if (!text.includes("\n")) {
    return <>{renderInlineMarkup(text, sources)}</>;
  }
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => (
        <span key={i}>
          {i > 0 && <br />}
          {renderInlineMarkup(line, sources)}
        </span>
      ))}
    </>
  );
}

function Block({ block, sources }: { block: ContentBlock; sources?: ArticleSource[] }) {
  switch (block.type) {
    case "paragraph":
      // Empty paragraph = intentional blank line (Enter on a blank line in the editor).
      // Use a real spacer height so it cannot collapse away in the layout.
      if (!block.text.trim()) {
        return <div className="h-6 sm:h-8" aria-hidden="true" />;
      }
      return (
        <p className="mb-6 whitespace-pre-wrap text-lg leading-relaxed text-offwhite last:mb-0">
          <ParagraphBody text={block.text} sources={sources} />
        </p>
      );

    case "heading": {
      const sizes = { 1: "text-3xl", 2: "text-2xl", 3: "text-xl" } as const;
      const Tag = (`h${block.level}`) as "h1" | "h2" | "h3";
      const color = block.level === 1 ? "text-white" : "text-accent";
      const top = block.level === 1 ? "mt-10 mb-4" : block.level === 2 ? "mt-10 mb-4" : "mt-8 mb-3";
      return (
        <Tag className={`font-serif font-extrabold ${color} ${sizes[block.level]} ${top}`}>
          {renderInlineMarkup(block.text, sources)}
        </Tag>
      );
    }

    case "list": {
      const ListTag = block.style === "numbered" ? "ol" : "ul";
      return (
        <ListTag
          className={`mb-6 ml-6 space-y-2 text-lg leading-relaxed text-offwhite ${
            block.style === "numbered" ? "list-decimal" : "list-disc"
          }`}
        >
          {block.items.map((item, i) => (
            <li key={i}>{renderInlineMarkup(item, sources)}</li>
          ))}
        </ListTag>
      );
    }

    case "blockquote":
      // Quoted speech: left vertical rule + italics, matching the treatment
      // seen in professional health reporting (e.g. healthtimes.co.zw).
      return (
        <blockquote className="mb-6 border-l-4 border-gray-400 pl-5 text-lg italic leading-relaxed text-gray-secondary-light">
          {renderInlineMarkup(block.text, sources)}
        </blockquote>
      );

    case "pullquote":
      return (
        <figure className="my-8 border-y border-charcoal py-6 text-center">
          <blockquote className="font-serif text-2xl font-bold leading-snug text-white sm:text-3xl">
            {renderInlineMarkup(block.text, sources)}
          </blockquote>
          {block.attribution && (
            <figcaption className="mt-3 text-sm text-gray-muted">{block.attribution}</figcaption>
          )}
        </figure>
      );

    case "image":
      // In-body images (including screenshots of posts) must display at their
      // natural aspect ratio so the full image is visible. Do not force a
      // fixed crop. Preview/hero images are rendered separately and are unaffected.
      return (
        <figure className="my-8">
          <div className="w-full overflow-hidden bg-charcoal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={block.url}
              alt={block.alt}
              className="mx-auto block h-auto max-h-[90vh] w-full max-w-full object-contain"
            />
          </div>
          {(block.caption || block.credit) && (
            <figcaption className="mt-2 text-sm text-gray-muted">
              {block.caption}
              {block.caption && block.credit && " — "}
              {block.credit && <span>{block.credit}</span>}
            </figcaption>
          )}
        </figure>
      );

    case "video":
      return (
        <figure className="my-8">
          <div className="aspect-video w-full overflow-hidden bg-charcoal">
            <iframe
              src={block.url}
              title={block.description ?? "Embedded video"}
              className="h-full w-full"
              allowFullScreen
            />
          </div>
          {(block.caption || block.credit) && (
            <figcaption className="mt-2 text-sm text-gray-muted">
              {block.caption}
              {block.caption && block.credit && " — "}
              {block.credit && <span>{block.credit}</span>}
            </figcaption>
          )}
        </figure>
      );

    case "divider":
      return <hr className="my-8 border-charcoal" />;
  }
}
