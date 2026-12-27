"use server";

import { revalidatePath } from "next/cache";
import { requireResearchUser } from "./guard";

export async function saveTrainingProfile(formData: FormData) {
  const principles = String(formData.get("principles") ?? "").trim();
  const { supabase, user } = await requireResearchUser();
  if (!principles) return;
  const { data } = await supabase.from("editorial_style_profiles").select("id").limit(1);
  if (data?.[0]) {
    await supabase.from("editorial_style_profiles").update({ principles, audience: "The Mmwa Health Network" }).eq("id", data[0].id);
  } else {
    await supabase.from("editorial_style_profiles").insert({
      owner_id: user.id,
      audience: "The Mmwa Health Network",
      principles,
    });
  }
  revalidatePath("/research/training");
}

export async function addApprovedTraining(formData: FormData) {
  const title = String(formData.get("title") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!title || !note) return;
  const { supabase, user } = await requireResearchUser();
  await supabase.from("editorial_memory").insert({
    owner_id: user.id,
    session_id: null,
    topic: `training-approved:${title.slice(0, 80)}`,
    note,
  });
  revalidatePath("/research/training");
}

export async function updateTraining(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!id || !note) return;
  const { supabase } = await requireResearchUser();
  await supabase.from("editorial_memory").update({ note }).eq("id", id).like("topic", "training-approved:%");
  revalidatePath("/research/training");
}

export async function saveNamedTraining(formData: FormData) {
  const topic = String(formData.get("topic") ?? "");
  const note = String(formData.get("note") ?? "").trim();
  if (!topic.startsWith("training-approved:") || !note) return;
  const { supabase, user } = await requireResearchUser();
  const { data } = await supabase.from("editorial_memory").select("id").eq("topic", topic).is("session_id", null).limit(1);
  if (data?.[0]) {
    await supabase.from("editorial_memory").update({ note }).eq("id", data[0].id);
  } else {
    await supabase.from("editorial_memory").insert({
      owner_id: user.id,
      session_id: null,
      topic,
      note,
    });
  }
  revalidatePath("/research/training");
}

export async function removeTraining(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const { supabase } = await requireResearchUser();
  await supabase.from("editorial_memory").delete().eq("id", id).like("topic", "training-approved:%");
  revalidatePath("/research/training");
}
