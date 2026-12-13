"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";

export async function submitLeave(formData: FormData) {
  const { supabase, user } = await requireRole("student");

  const from = String(formData.get("from") ?? "");
  const to = String(formData.get("to") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const type = String(formData.get("type") ?? "personal");
  const classId = String(formData.get("class_id") ?? "") || null;
  const file = formData.get("document");

  if (!from || !to || to < from) {
    throw new Error("Choose a valid start and end date.");
  }
  if (reason.length < 5) {
    throw new Error("Write a short reason (at least 5 characters).");
  }

  // A second click on a slow connection used to file the same request twice.
  // If it is already waiting for review, say so instead of adding another.
  const { data: pending } = await supabase
    .from("leave_requests")
    .select("id")
    .eq("student_id", user.id)
    .eq("from_date", from)
    .eq("to_date", to)
    .eq("status", "pending")
    .limit(1);

  if (pending && pending.length > 0) {
    throw new Error(
      "You already have a pending request for these dates. Check “Your requests” below, or choose different dates.",
    );
  }

  const { data: leave, error } = await supabase
    .from("leave_requests")
    .insert({
      student_id: user.id,
      class_id: classId,
      type,
      from_date: from,
      to_date: to,
      reason,
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  if (file instanceof File && file.size > 0) {
    const isPdf =
      file.type === "application/pdf" ||
      file.name.toLowerCase().endsWith(".pdf");
    if (!isPdf) {
      throw new Error("Documents must be uploaded as PDF files.");
    }
    if (file.size > 10 * 1024 * 1024) {
      throw new Error("The PDF must be smaller than 10 MB.");
    }

    const path = `${user.id}/${leave.id}/${Date.now()}-${file.name}`;
    const upload = await supabase.storage.from("documents").upload(path, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

    if (!upload.error) {
      await supabase.from("documents").insert({
        owner_id: user.id,
        leave_request_id: leave.id,
        file_path: path,
        file_name: file.name,
        mime_type: file.type,
        size_bytes: file.size,
      });
    }
  }

  await supabase.from("notifications").insert({
    user_id: user.id,
    kind: "leave",
    title: "Leave request submitted",
    body: `${type} leave, ${from} to ${to}. Waiting for review.`,
    link: "/student/leave",
  });

  revalidatePath("/student/leave");
  revalidatePath("/student");
}
