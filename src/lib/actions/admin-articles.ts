"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin, logAdminAction } from "@/lib/cms/admin-guard";
import { createServiceClient, isServiceRoleConfigured } from "@/lib/supabase/service";
import { sendNewArticlePush } from "@/lib/push/send";
import { shareArticleToBufferX } from "@/lib/social/buffer";
import { getArticleForEdit } from "@/lib/cms/admin-queries";
import { uniqueSlug } from "@/lib/cms/slug";

// NOTE: This file may be larger in the repo; we only patch setArticleStatus's Buffer branch
// via a surgical approach if the full file is needed. Re-read and only replace setArticleStatus.
