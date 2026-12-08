"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteComment,
  hideComment,
  replyAsAdmin,
  unhideComment,
  type AdminCommentRow,
} from "@/lib/actions/comments";

function formatDate(iso: string) {
  return new Date(iso).toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function articlePath(comment: AdminCommentRow) {
  return `/article/${comment.articleSlug}`;
}

export function CommentModerationList({ comments }: { comments: AdminCommentRow[] }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState("");
  const [replyError, setReplyError] = useState<string | null>(null);

  function onHide(comment: AdminCommentRow) {
    startTransition(async () => {
      await hideComment(comment.id, articlePath(comment));
      router.refresh();
    });
  }

  function onUnhide(comment: AdminCommentRow) {
    startTransition(async () => {
      await unhideComment(comment.id, articlePath(comment));
      router.refresh();
    });
  }

  function onDelete(comment: AdminCommentRow) {
    if (!confirm("Delete this comment permanently?")) return;
    startTransition(async () => {
      await deleteComment(comment.id, articlePath(comment));
      router.refresh();
    });
  }

  function onReply(comment: AdminCommentRow) {
    setReplyError(null);
    const text = replyBody.trim();
    if (!text) {
      setReplyError("Reply cannot be empty.");
      return;
    }
    startTransition(async () => {
      const result = await replyAsAdmin(comment.articleId, articlePath(comment), comment.id, text);
      if ("error" in result) {
        setReplyError(result.error);
        return;
      }
      setReplyBody("");
      setReplyingId(null);
      router.refresh();
    });
  }

  if (comments.length === 0) {
    return <p className="mt-8 text-gray-muted">No comments yet.</p>;
  }

  return (
    <div className="mt-8 space-y-4">
      {comments.map((comment) => (
        <div key={comment.id} className="border border-charcoal bg-charcoal-deep p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm">
              <span className="font-semibold text-white">{comment.authorName}</span>
              {comment.isStaff ? (
                <span className="ml-2 border border-accent/40 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                  Network
                </span>
              ) : null}
              <span className="ml-2 text-gray-muted">on</span>{" "}
              <Link
                href={articlePath(comment)}
                target="_blank"
                className="focus-ring text-accent hover:underline"
              >
                {comment.articleTitle}
              </Link>
              {comment.parentId ? (
                <span className="ml-2 text-xs text-gray-muted">(reply)</span>
              ) : null}
            </div>
            <span
              className={`border px-2 py-1 text-[11px] font-bold uppercase tracking-wide ${
                comment.status === "visible"
                  ? "border-charcoal text-gray-muted"
                  : "border-live-red/40 text-live-red"
              }`}
            >
              {comment.status}
            </span>
          </div>
          <p className="mt-2 text-sm text-gray-secondary-light">{comment.body}</p>
          <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
            <span className="text-gray-muted">{formatDate(comment.createdAt)}</span>
            {comment.status === "visible" ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => onHide(comment)}
                className="focus-ring font-semibold text-gray-secondary-light hover:text-accent disabled:opacity-50"
              >
                Hide
              </button>
            ) : (
              <button
                type="button"
                disabled={isPending}
                onClick={() => onUnhide(comment)}
                className="focus-ring font-semibold text-gray-secondary-light hover:text-accent disabled:opacity-50"
              >
                Unhide
              </button>
            )}
            <button
              type="button"
              disabled={isPending}
              onClick={() => {
                setReplyingId(replyingId === comment.id ? null : comment.id);
                setReplyBody("");
                setReplyError(null);
              }}
              className="focus-ring font-semibold text-accent hover:text-white disabled:opacity-50"
            >
              Reply as Network
            </button>
            <button
              type="button"
              disabled={isPending}
              onClick={() => onDelete(comment)}
              className="focus-ring font-semibold text-live-red hover:underline disabled:opacity-50"
            >
              Delete
            </button>
          </div>
          {replyingId === comment.id ? (
            <div className="mt-4 border-t border-charcoal pt-4">
              <label className="text-xs font-semibold uppercase tracking-wide text-gray-muted">
                Reply as The Mmwa Health Network
              </label>
              <textarea
                rows={3}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                className="focus-ring mt-2 w-full border border-white/15 bg-black px-3 py-2 text-sm text-offwhite"
                placeholder="Write an official reply…"
              />
              {replyError ? (
                <p className="mt-1 text-xs text-live-red" role="alert">
                  {replyError}
                </p>
              ) : null}
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => onReply(comment)}
                  className="focus-ring bg-accent px-3 py-1.5 text-xs font-bold text-black hover:opacity-90 disabled:opacity-50"
                >
                  Post reply
                </button>
                <button
                  type="button"
                  onClick={() => setReplyingId(null)}
                  className="focus-ring border border-white/20 px-3 py-1.5 text-xs text-offwhite"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
}
