"use server";

import { requireRole } from "@/lib/auth";

/**
 * EMA answers from the student's own record first. That path never needs an
 * external model and never invents a number. If an AI provider is configured
 * the question can be extended later; without one, the honest fallback is a
 * direct answer from the database, not a fabricated AI reply.
 */
export async function askEma(question: string) {
  const { supabase, user } = await requireRole("student");
  const q = question.toLowerCase();
  const started = Date.now();

  if (/attendance|percent|75/.test(q)) {
    const { data } = await supabase
      .from("attendance_stats")
      .select("sessions_held, sessions_attended, percentage, below_threshold")
      .eq("student_id", user.id)
      .maybeSingle();

    const answer =
      data?.percentage == null
        ? "No attendance has been recorded for you yet, so there is no percentage to report."
        : `Your attendance is ${Number(data.percentage).toFixed(2)}% (${data.sessions_attended} of ${data.sessions_held} sessions). The threshold is 75%${data.below_threshold ? ", so you are currently below it" : ""}.`;

    await log(user.id, "attendance", started);
    return answer;
  }

  if (/leave|medical|absent/.test(q)) {
    const { data } = await supabase
      .from("leave_requests")
      .select("status, from_date, to_date")
      .eq("student_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    await log(user.id, "leave", started);
    return data
      ? `Your latest leave request (${data.from_date} to ${data.to_date}) is ${data.status}. You can attach or review documents on the Leave page.`
      : "You have not submitted a leave request yet. Use the Leave page to submit one with a medical or official document.";
  }

  await log(user.id, "general", started);
  return "I can answer from your record: ask about your attendance percentage or your latest leave request. For other questions, please check Notices or ask your teacher — I would rather say that than guess.";
}

async function log(userId: string, kind: string, started: number) {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  await supabase.from("ai_requests").insert({
    user_id: userId,
    kind: "ema",
    latency_ms: Date.now() - started,
    status: "fallback",
  });
}
