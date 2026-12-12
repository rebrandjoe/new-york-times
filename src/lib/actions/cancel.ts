"use server";

import { processCancel, type CancelLookup } from "@/lib/cancel/service";
import type { CancelKind } from "@/lib/cancel/types";

export type CancelFormState = {
  status: "idle" | "success" | "already" | "error";
  message?: string;
  accessEndLabel?: string | null;
};

export async function submitCancelForm(
  _prev: CancelFormState,
  formData: FormData
): Promise<CancelFormState> {
  const kind = String(formData.get("kind") ?? "") as CancelKind;
  const token = String(formData.get("token") ?? "").trim();
  const reasonRaw = String(formData.get("reason") ?? "").trim();
  const reason = reasonRaw || null;

  if (kind !== "newsletter" && kind !== "premium") {
    return { status: "error", message: "Invalid cancellation request." };
  }

  const result = await processCancel({ kind, token, reason });
  if (!result.ok) {
    return {
      status: "error",
      message:
        "This link is not valid. If you need help, contact contact@josephmmwa.com.",
    };
  }
  if (result.already) {
    return { status: "already", accessEndLabel: result.accessEndLabel };
  }
  return { status: "success", accessEndLabel: result.accessEndLabel };
}

export type { CancelLookup };
