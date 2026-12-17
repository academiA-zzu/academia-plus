"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { prepareUpload, storagePath, uploadPrivate } from "@/lib/uploads";

/**
 * Changes the student's own profile photo.
 *
 * This is the only field a student can change on their profile. Passport, visa,
 * residence-permit and contact details are view-only for students and are
 * updated by the faculty who teach their class (app/faculty/students/actions.ts).
 */
export async function uploadAvatar(formData: FormData) {
  const { supabase, user } = await requireRole("student");

  const raw = formData.get("file");
  if (!(raw instanceof File) || raw.size === 0) {
    return { error: "Choose a photo first." };
  }
  if (!/^image\/(jpeg|png)$/i.test(raw.type)) {
    return { error: "Use a JPG or PNG photo." };
  }
  if (raw.size > 5 * 1024 * 1024) {
    return { error: "Keep the photo under 5 MB." };
  }

  const prepared = await prepareUpload(raw);
  if (prepared.error || !prepared.upload) {
    return { error: prepared.error ?? "Could not read that photo." };
  }
  if (prepared.upload.kind !== "image") {
    return { error: "Use a JPG or PNG photo." };
  }

  const path = storagePath("profile", user.id, prepared.upload.fileName);
  const uploadError = await uploadPrivate(supabase, path, prepared.upload);
  if (uploadError) return { error: uploadError };

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: path, updated_at: new Date().toISOString() })
    .eq("id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/student/profile");
  revalidatePath("/student");
  return { ok: true };
}
