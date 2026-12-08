"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createPublicClient } from "@/lib/supabase/public";
import { requireAdmin, logAdminAction } from "@/lib/cms/admin-guard";
import type { CommentFormState } from "./form-state";

export interface CommentRow {
  id: string;
  authorName: string;
  body: string;
  createdAt: string;
  isOwn: boolean;
  parentId: string | null;
  isStaff: boolean;
}

function mapRow(
  row: {
    id: string;
    author_name: string;
    body: string;
    created_at: string;
    user_id?: string | null;
    parent_id?: string | null;
    is_staff?: boolean | null;
  },
  userId?: string | null
): CommentRow {
  return {
    id: row.id,
    authorName: row.author_name,
    body: row.body,
    createdAt: row.created_at,
    isOwn: Boolean(userId && row.user_id === userId),
    parentId: row.parent_id ?? null,
    isStaff: Boolean(row.is_staff),
  };
}

/** Visible comments only — no cookies/session. Safe for cached article pages. */
export async function getPublicComments(articleId: string): Promise<CommentRow[]> {
  const supabase = createPublicClient();
  const { data } = await supabase
    .from("comments")
    .select("id, author_name, body, created_at, parent_id, is_staff")
    .eq("article_id", articleId)
    .eq("status", "visible")
    .order("created_at", { ascending: true });

  return (data ?? []).map((row) => mapRow(row));
}

export async function getComments(articleId: string): Promise<CommentRow[]> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data } = await supabase
    .from("comments")
    .select("id, author_name, body, created_at, user_id, status, parent_id, is_staff")
    .eq("article_id", articleId)
    .order("created_at", { ascending: true });

  return (data ?? [])
    .filter((row) => row.status === "visible" || row.user_id === user?.id)
    .map((row) => mapRow(row, user?.id));
}

export async function postComment(
  articleId: string,
  articlePath: string,
  _prevState: CommentFormState,
  formData: FormData
): Promise<CommentFormState> {
  const body = String(formData.get("body") ?? "").trim();
  const parentId = String(formData.get("parentId") ?? "").trim() || null;

  if (!body) {
    return { status: "error", message: "Please write something before posting." };
  }
  if (body.length > 2000) {
    return { status: "error", message: "Comments are limited to 2000 characters." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: "auth_required" };
  }

  const { data: recent } = await supabase
    .from("comments")
    .select("id")
    .eq("user_id", user.id)
    .gte("created_at", new Date(Date.now() - 15_000).toISOString())
    .limit(1)
    .maybeSingle();

  if (recent) {
    return { status: "error", message: "You're posting too quickly. Please wait a moment and try again." };
  }

  if (parentId) {
    const { data: parent } = await supabase
      .from("comments")
      .select("id, article_id")
      .eq("id", parentId)
      .eq("article_id", articleId)
      .maybeSingle();
    if (!parent) {
      return { status: "error", message: "The comment you are replying to was not found." };
    }
  }

  const authorName =
    (user.user_metadata?.full_name as string | undefined)?.trim() || user.email?.split("@")[0] || "Reader";

  const insertPayload: Record<string, unknown> = {
    article_id: articleId,
    user_id: user.id,
    author_name: authorName,
    body,
    parent_id: parentId,
    is_staff: false,
  };

  const { error } = await supabase.from("comments").insert(insertPayload);

  if (error) {
    const { error: err2 } = await supabase.from("comments").insert({
      article_id: articleId,
      user_id: user.id,
      author_name: authorName,
      body,
    });
    if (err2) {
      return { status: "error", message: "Could not post your comment. Please try again." };
    }
  }

  revalidatePath(articlePath);
  return { status: "success" };
}

/** Admin reply from dashboard — published as The Mmwa Health Network. */
export async function replyAsAdmin(
  articleId: string,
  articlePath: string,
  parentId: string | null,
  body: string
): Promise<{ ok: true } | { error: string }> {
  const { supabase, user } = await requireAdmin();
  const text = body.trim();
  if (!text) return { error: "Reply cannot be empty." };
  if (text.length > 2000) return { error: "Replies are limited to 2000 characters." };

  const insertPayload: Record<string, unknown> = {
    article_id: articleId,
    user_id: user.id,
    author_name: "The Mmwa Health Network",
    body: text,
    parent_id: parentId,
    is_staff: true,
    status: "visible",
  };

  const { error } = await supabase.from("comments").insert(insertPayload);
  if (error) {
    const { error: err2 } = await supabase.from("comments").insert({
      article_id: articleId,
      user_id: user.id,
      author_name: "The Mmwa Health Network",
      body: text,
      status: "visible",
    });
    if (err2) return { error: "Could not post reply." };
  }

  await logAdminAction(supabase, user.email!, "reply_comment", "comments", articleId);
  revalidatePath(articlePath);
  revalidatePath("/admin/comments");
  return { ok: true };
}

export async function hideComment(commentId: string, articlePath: string) {
  const { supabase, user } = await requireAdmin();
  await supabase.from("comments").update({ status: "hidden" }).eq("id", commentId);
  await logAdminAction(supabase, user.email!, "hide_comment", "comments", commentId);
  revalidatePath(articlePath);
  revalidatePath("/admin/comments");
}

export async function unhideComment(commentId: string, articlePath: string) {
  const { supabase, user } = await requireAdmin();
  await supabase.from("comments").update({ status: "visible" }).eq("id", commentId);
  await logAdminAction(supabase, user.email!, "unhide_comment", "comments", commentId);
  revalidatePath(articlePath);
  revalidatePath("/admin/comments");
}

export async function deleteComment(commentId: string, articlePath: string) {
  const { supabase, user } = await requireAdmin();
  await supabase.from("comments").delete().eq("id", commentId);
  await logAdminAction(supabase, user.email!, "delete_comment", "comments", commentId);
  revalidatePath(articlePath);
  revalidatePath("/admin/comments");
}

export interface AdminCommentRow extends CommentRow {
  articleId: string;
  articleTitle: string;
  articleSlug: string;
  status: "visible" | "hidden";
}

export async function getAllCommentsForAdmin(): Promise<AdminCommentRow[]> {
  const { supabase } = await requireAdmin();
  const { data } = await supabase
    .from("comments")
    .select("id, author_name, body, created_at, status, parent_id, is_staff, article:articles(id, title, slug)")
    .order("created_at", { ascending: false });

  return (data ?? []).map((row) => {
    const article = row.article as unknown as { id: string; title: string; slug: string } | null;
    return {
      id: row.id,
      authorName: row.author_name,
      body: row.body,
      createdAt: row.created_at,
      isOwn: false,
      parentId: (row as { parent_id?: string | null }).parent_id ?? null,
      isStaff: Boolean((row as { is_staff?: boolean }).is_staff),
      status: row.status as "visible" | "hidden",
      articleId: article?.id ?? "",
      articleTitle: article?.title ?? "Unknown article",
      articleSlug: article?.slug ?? "",
    };
  });
}
