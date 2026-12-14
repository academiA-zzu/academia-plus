"use server";

import { revalidatePath } from "next/cache";
import { getSessionProfile } from "@/lib/auth";
import { markThreadRead, messagingReady } from "@/lib/messaging";

export type MessageResult = { ok: boolean; message: string };

const MISSING = {
  ok: false,
  message:
    "Messaging is not switched on yet. Ask the university administrator to enable it, then try again.",
} as const;

function revalidateThreads() {
  for (const path of [
    "/student/messages",
    "/student",
    "/faculty/messages",
    "/faculty",
    "/faculty/progress",
  ]) {
    revalidatePath(path);
  }
}

/**
 * Send one message.
 *
 * The browser supplies the class and the other person, but neither is trusted:
 * the pair is looked up again here, so a student cannot post into a class they
 * are not in and a teacher cannot post to a student they do not teach.
 */
export async function sendMessage(formData: FormData): Promise<MessageResult> {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user || !profile) return { ok: false, message: "Sign in again." };

  const body = String(formData.get("body") ?? "").trim();
  const classId = String(formData.get("class_id") ?? "");
  const otherId = String(formData.get("with") ?? "");

  if (body.length === 0)
    return { ok: false, message: "Write something first." };
  if (body.length > 2000) {
    return { ok: false, message: "Keep the message under 2000 characters." };
  }
  if (!classId || !otherId) {
    return { ok: false, message: "That conversation is missing its class." };
  }

  if (!(await messagingReady(supabase))) return MISSING;

  let studentId: string;
  let facultyId: string;

  if (profile.role === "student") {
    const { data: membership } = await supabase
      .from("class_members")
      .select("class_id, classes!class_members_class_id_fkey(id, faculty_id)")
      .eq("student_id", user.id)
      .eq("class_id", classId)
      .maybeSingle();

    const klass = (membership?.classes ?? null) as {
      id?: string;
      faculty_id?: string | null;
    } | null;

    if (!klass || klass.faculty_id !== otherId) {
      return { ok: false, message: "That class is not yours." };
    }
    studentId = user.id;
    facultyId = otherId;
  } else if (profile.role === "faculty") {
    const [{ data: klass }, { data: membership }] = await Promise.all([
      supabase
        .from("classes")
        .select("id")
        .eq("id", classId)
        .eq("faculty_id", user.id)
        .maybeSingle(),
      supabase
        .from("class_members")
        .select("student_id")
        .eq("class_id", classId)
        .eq("student_id", otherId)
        .maybeSingle(),
    ]);

    if (!klass || !membership) {
      return { ok: false, message: "That student is not on your roster." };
    }
    studentId = otherId;
    facultyId = user.id;
  } else {
    return { ok: false, message: "Administrators do not send class messages." };
  }

  const { error } = await supabase.from("messages").insert({
    class_id: classId,
    student_id: studentId,
    faculty_id: facultyId,
    sender_id: user.id,
    body,
  });

  if (error) {
    if (/relation .* does not exist|schema cache/i.test(error.message)) {
      return MISSING;
    }
    return { ok: false, message: error.message };
  }

  // The notification is a courtesy, not part of the message: a refused insert
  // (older database, no notify_user function) must not lose the text.
  try {
    await supabase.rpc("notify_user", {
      target_id: otherId,
      kind: "message",
      title: `New message from ${profile.full_name ?? user.email ?? "AcademiA+"}`,
      body: body.slice(0, 140),
      link:
        profile.role === "student"
          ? `/faculty/messages?with=${studentId}`
          : `/student/messages?with=${facultyId}`,
    });
  } catch {
    // ignored on purpose
  }

  revalidateThreads();
  return { ok: true, message: "Sent." };
}

/** Mark the other side's messages in one thread as read. */
export async function markRead(formData: FormData): Promise<MessageResult> {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user || !profile) return { ok: false, message: "Sign in again." };

  const classId = String(formData.get("class_id") ?? "");
  const otherId = String(formData.get("with") ?? "");
  if (!classId || !otherId) return { ok: false, message: "Nothing to mark." };

  if (profile.role === "student") {
    await markThreadRead(supabase, {
      studentId: user.id,
      facultyId: otherId,
      reader: "student",
    });
  } else if (profile.role === "faculty") {
    await markThreadRead(supabase, {
      studentId: otherId,
      facultyId: user.id,
      reader: "faculty",
    });
  }

  revalidatePath("/student/messages");
  revalidatePath("/faculty/messages");
  return { ok: true, message: "" };
}

/**
 * Unread messages for the signed-in person, for the shell badge.
 *
 * Returns null when messaging has not been set up yet or nobody is signed in,
 * so the badge simply does not render.
 */
export async function unreadMessages(): Promise<number | null> {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user || !profile) return null;
  if (profile.role !== "student" && profile.role !== "faculty") return null;

  const column =
    profile.role === "student" ? "read_by_student_at" : "read_by_faculty_at";
  const match = profile.role === "student" ? "student_id" : "faculty_id";

  const { count, error } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq(match, user.id)
    .neq("sender_id", user.id)
    .is(column, null);

  if (error) return null;
  return count ?? 0;
}
