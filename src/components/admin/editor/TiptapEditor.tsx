"use client";

import { useEffect } from "react";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Link from "@tiptap/extension-link";
import { Fragment, Slice, type Node as PMNode } from "@tiptap/pm/model";
import type { ContentBlock } from "@/lib/cms/blocks";
import type { CmsMedia } from "@/lib/cms/types";
import { blocksToTiptapDoc, tiptapDocToBlocks } from "@/lib/cms/tiptap-blocks";
import { ArticleImage } from "./ArticleImageExtension";
import { ArticleVideo } from "./ArticleVideoExtension";
import { PullQuote } from "./PullQuoteExtension";
import { EditorToolbar } from "./EditorToolbar";

/** Split pasted draft text into paragraph strings (Word / Docs / Notes / chat). */
function splitDraftParagraphs(raw: string): string[] {
  const normalized = raw.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
  let parts = normalized.split(/\n{2,}/).map((p) => p.trim());
  // Many drafts use a single newline between paragraphs
  if (parts.length === 1 && normalized.includes("\n")) {
    parts = normalized.split("\n").map((p) => p.trim());
  }
  return parts.filter((p) => p.length > 0);
}

export function TiptapEditor({
  blocks,
  onChange,
  media,
  onMediaUploaded,
  articleId,
}: {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  media: CmsMedia[];
  onMediaUploaded?: (media: CmsMedia) => void;
  articleId?: string;
}) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] } }),
      Placeholder.configure({ placeholder: "Start writing…" }),
      Link.configure({
        openOnClick: false,
        autolink: false,
        HTMLAttributes: { class: "text-accent underline underline-offset-2" },
      }),
      ArticleImage.configure({ media, onUploaded: onMediaUploaded }),
      ArticleVideo,
      PullQuote,
    ],
    content: blocksToTiptapDoc(blocks),
    onUpdate: ({ editor }) => onChange(tiptapDocToBlocks(editor.getJSON())),
    editorProps: {
      attributes: {
        class: "px-5 py-6 sm:px-8 sm:py-8",
      },
      /**
       * Plain-text drafts (Word / Docs / Notes / email / chat) must always paste.
       * Build simple paragraph nodes from text/plain only — no markdown parse
       * on paste (that path could throw and swallow the paste).
       * On any failure, return false so ProseMirror's default paste runs.
       */
      handlePaste: (view, event) => {
        try {
          const clipboard = event.clipboardData;
          if (!clipboard) return false;

          const raw = clipboard.getData("text/plain") ?? "";
          if (!raw.trim()) return false;

          const parts = splitDraftParagraphs(raw);
          if (parts.length === 0) return false;

          const { schema } = view.state;
          const paragraph = schema.nodes.paragraph;
          if (!paragraph) return false;

          const nodes: PMNode[] = [];
          for (const part of parts) {
            // schema.text throws on empty string — parts are already non-empty
            nodes.push(paragraph.create(null, schema.text(part)));
          }
          if (nodes.length === 0) return false;

          event.preventDefault();
          const slice = new Slice(Fragment.fromArray(nodes), 0, 0);
          const tr = view.state.tr.replaceSelection(slice).scrollIntoView();
          view.dispatch(tr);
          return true;
        } catch (err) {
          console.error("[editor] paste failed, using default handler", err);
          return false;
        }
      },
    },
  });

  useEffect(() => {
    if (!editor) return;
    const imageExtension = editor.extensionManager.extensions.find((e) => e.name === "articleImage");
    if (imageExtension) {
      imageExtension.options.media = media;
      imageExtension.options.onUploaded = onMediaUploaded;
    }
  }, [editor, media, onMediaUploaded]);

  if (!editor) return null;

  return (
    <div className="tiptap-editor border border-charcoal bg-charcoal-deep">
      <EditorToolbar editor={editor} articleId={articleId} />
      <EditorContent editor={editor} />
    </div>
  );
}
