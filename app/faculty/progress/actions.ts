"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

/** A teacher confirms a renewed document, through the scoped SQL helper. */
export async function verifyStudentDocument(formData: FormData) {
  const { supabase } = await requireRole("faculty");
  const id = String(formData.get("documentId") ?? "");
  if (!id) return;
  await supabase.rpc("verify_document", { p_document: id });
  revalidatePath("/faculty/progress");
}
