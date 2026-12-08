"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { postComment, type CommentRow } from "@/lib/actions/comments";
import { initialCommentState } from "@/lib/actions/form-state";

function draftKey(articleId: string) {
  return `comment-draft:${articleId}`;
}

function formatCommentDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function CommentItem({
  comment,
  depth,
  onReply,
}: {
  comment: CommentRow;
  depth: number;
  onReply: (id: string, author: string) => void;
}) {
  return (
    <li className={depth > 0 ? "ml-6 border-l border-charcoal pl-4 sm:ml-10" : ""}>
      <div className="flex gap-3">
        <div
          className={`flex h-9 w-9 shrink-0 items-center justify-center text-xs font-bold ${
            comment.isStaff ? "bg-accent text-black" : "bg-charcoal text-accent"
          }`}
          aria-hidden
        >
          {comment.isStaff ? "N" : initials(comment.authorName)}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
            <span className="text-sm font-semibold text-white">
              {comment.authorName}
              {comment.isStaff ? (
                <span className="ml-2 border border-accent/40 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                  Network
                </span>
              ) : null}
            </span>
            <span className="text-xs text-gray-muted">{formatCommentDate(comment.createdAt)}</span>
            {comment.isOwn ? <span className="text-xs text-gray-muted">(you)</span> : null}
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-gray-secondary-light">
            {comment.body}
          </p>
          {depth < 3 ? (
            <button
              type="button"
              onClick={() => onReply(comment.id, comment.authorName)}
              className="focus-ring mt-2 text-xs font-semibold uppercase tracking-wide text-accent hover:text-white"
            >
              Reply
            </button>
          ) : null}
        </div>
      </div>
    </li>
  );
}

export function Comments({
  articleId,
  articlePath,
  initialComments,
}: {
  articleId: string;
  articlePath: string;
  initialComments: CommentRow[];
}) {
  const boundPostComment = postComment.bind(null, articleId, articlePath);
  const [state, formAction] = useActionState(boundPostComment, initialCommentState);
  const [body, setBody] = useState(() => {
    try {
      return sessionStorage.getItem(draftKey(articleId)) ?? "";
    } catch {
      return "";
    }
  });
  const [replyTo, setReplyTo] = useState<{ id: string; author: string } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.status === "success") {
      const timeout = setTimeout(() => {
        setBody("");
        setReplyTo(null);
      }, 0);
      try {
        sessionStorage.removeItem(draftKey(articleId));
      } catch {}
      formRef.current?.reset();
      return () => clearTimeout(timeout);
    }
    if (state.status === "auth_required") {
      try {
        sessionStorage.setItem(draftKey(articleId), body);
      } catch {}
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status]);

  const roots = useMemo(() => {
    const byParent = new Map<string | null, CommentRow[]>();
    for (const c of initialComments) {
      const key = c.parentId ?? null;
      const list = byParent.get(key) ?? [];
      list.push(c);
      byParent.set(key, list);
    }
    return byParent;
  }, [initialComments]);

  function renderThread(parentId: string | null, depth: number): React.ReactNode {
    const list = roots.get(parentId) ?? [];
    if (list.length === 0) return null;
    return (
      <ul className={depth === 0 ? "mt-8 space-y-6" : "mt-4 space-y-4"}>
        {list.map((comment) => (
          <div key={comment.id}>
            <CommentItem
              comment={comment}
              depth={depth}
              onReply={(id, author) => {
                setReplyTo({ id, author });
                document.getElementById("comment-body")?.focus();
              }}
            />
            {renderThread(comment.id, depth + 1)}
          </div>
        ))}
      </ul>
    );
  }

  return (
    <section className="mx-auto max-w-3xl border-t border-charcoal px-4 py-12 sm:px-6 lg:px-8">
      <h2 className="font-serif text-2xl font-extrabold text-white">
        Comments {initialComments.length > 0 && `(${initialComments.length})`}
      </h2>

      <form ref={formRef} action={formAction} className="mt-6">
        {replyTo ? (
          <div className="mb-3 flex items-center justify-between gap-3 border border-charcoal bg-charcoal-deep px-3 py-2 text-xs text-gray-secondary-light">
            <span>
              Replying to <strong className="text-white">{replyTo.author}</strong>
            </span>
            <button
              type="button"
              onClick={() => setReplyTo(null)}
              className="focus-ring font-semibold text-accent hover:text-white"
            >
              Cancel
            </button>
            <input type="hidden" name="parentId" value={replyTo.id} />
          </div>
        ) : null}
        <label htmlFor="comment-body" className="sr-only">
          Write a comment
        </label>
        <textarea
          id="comment-body"
          name="body"
          rows={3}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder={replyTo ? `Reply to ${replyTo.author}…` : "Share your thoughts on this story…"}
          className="focus-ring w-full border border-white/10 bg-charcoal-deep px-4 py-3 text-sm text-offwhite placeholder:text-gray-muted"
        />
        {state.status === "error" && (
          <p className="mt-2 text-sm text-live-red" role="alert">
            {state.message}
          </p>
        )}
        {state.status === "auth_required" && (
          <p className="mt-2 text-sm text-gray-secondary-light">
            Please{" "}
            <Link href="/sign-in" className="font-semibold text-accent hover:underline">
              sign in
            </Link>{" "}
            to comment.
          </p>
        )}
        {state.status === "success" && (
          <p className="mt-2 text-sm text-success">Comment posted.</p>
        )}
        <div className="mt-3">
          <button
            type="submit"
            className="focus-ring bg-accent px-4 py-2 text-sm font-bold text-black hover:opacity-90"
          >
            {replyTo ? "Post reply" : "Post comment"}
          </button>
        </div>
      </form>

      {initialComments.length === 0 ? (
        <p className="mt-8 text-sm text-gray-muted">No comments yet. Be the first to share your thoughts.</p>
      ) : (
        renderThread(null, 0)
      )}
    </section>
  );
}
