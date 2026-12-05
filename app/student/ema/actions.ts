"use server";

import { requireRole } from "@/lib/auth";
import { upcomingClasses } from "@/lib/student";
import { zzuCalendar, zzuSchedule } from "@/lib/zzu-data";

/**
 * EMA answers from the student's own record first. When a DeepSeek key is
 * configured, the model is given only that verified record and is told to
 * refuse anything outside it. Without a key, the same record is answered by
 * rules. Either way EMA never invents an attendance figure, a grade or a date.
 */
export async function askEma(question: string) {
  const { supabase, user } = await requireRole("student");
  const started = Date.now();

  const [{ data: stats }, { data: leave }, { data: memberships }] =
    await Promise.all([
      supabase
        .from("attendance_stats")
        .select("sessions_held, sessions_attended, percentage, below_threshold")
        .eq("student_id", user.id)
        .maybeSingle(),
      supabase
        .from("leave_requests")
        .select("status, from_date, to_date")
        .eq("student_id", user.id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle(),
      supabase
        .from("class_members")
        .select("class_id")
        .eq("student_id", user.id),
    ]);

  const classIds = (memberships ?? []).map((m) => m.class_id);
  const { data: quizzes } = classIds.length
    ? await supabase
        .from("quizzes")
        .select("id, title, closes_at, total_marks")
        .in("class_id", classIds)
        .eq("status", "published")
    : { data: [] };
  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("quiz_id, score, submitted_at")
    .eq("student_id", user.id);
  const attempted = new Map((attempts ?? []).map((a) => [a.quiz_id, a]));

  const attendance =
    stats?.percentage == null
      ? "No attendance recorded yet."
      : `Attendance ${Number(stats.percentage).toFixed(2)}% (${stats.sessions_attended} of ${stats.sessions_held} sessions), threshold 75%.`;
  const leaveText = leave
    ? `Latest leave ${leave.from_date} to ${leave.to_date}: ${leave.status}.`
    : "No leave requests.";

  // University context: the official ZZU timetable and calendar, so EMA can
  // answer "when is my next class" or "when is the holiday" from real data.
  const now = new Date();
  const classes = upcomingClasses(zzuSchedule, now)
    .slice(0, 4)
    .map(
      (c) =>
        `${c.classes?.code} ${c.classes?.name}, ${c.start.toLocaleString("en-GB")}, room ${c.room ?? "TBA"}`,
    )
    .join("\n- ");
  const events = zzuCalendar
    .map(
      (e) => `${e.title}: ${e.starts_on}${e.ends_on ? ` to ${e.ends_on}` : ""}`,
    )
    .join("\n- ");

  const universityContext = `University: Zhengzhou University (main campus, 100 Science Avenue).\nUpcoming classes:\n- ${classes || "none in the next week"}\nOfficial academic calendar:\n- ${events}`;

  const quizText = (quizzes ?? []).length
    ? (quizzes ?? [])
        .map((quiz) => {
          const attempt = attempted.get(quiz.id);
          return `${quiz.title}: ${attempt?.submitted_at ? `submitted, score ${attempt.score}` : "not attempted"}${quiz.closes_at ? `, closes ${quiz.closes_at}` : ""}`;
        })
        .join("\n- ")
    : "No published quizzes right now.";

  const downloadGuide = `Student documents available now:\n- Enrolment certificate: /student/documents/certificate (PDF download)\n- Marksheet: /student/documents/marksheet (PDF download)\n- Official leave form: /forms/leave-request.pdf (download, fill, then upload the signed PDF on the Leave page)\nGuide the student step by step to these links when they ask how to download a certificate, marksheet or leave form.`;

  const key = process.env.AI_API_KEY;
  if (key) {
    try {
      const base = process.env.AI_BASE_URL || "https://api.deepseek.com";
      const model = process.env.AI_MODEL || "deepseek-chat";
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        Number(process.env.AI_TIMEOUT_MS ?? 5000),
      );

      const response = await fetch(`${base}/chat/completions`, {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.2,
          max_tokens: 220,
          messages: [
            {
              role: "system",
              content:
                "You are EMA, the Zhengzhou University campus assistant. Answer briefly, clearly and helpfully using the verified student record and the official university timetable/calendar provided. You may explain what a date or rule means, but never invent numbers, dates, grades, rooms or policies. If the answer is not in the provided information, say so and suggest the relevant page (Attendance, Routine, Leave, Notices).",
            },
            {
              role: "user",
              content: `Verified student record:\n- ${attendance}\n- ${leaveText}\n- Quizzes and exams:\n- ${quizText}\n\nOfficial university information:\n${universityContext}\n\n${downloadGuide}\n\nStudent question: ${question}`,
            },
          ],
        }),
      });
      clearTimeout(timeout);

      if (response.ok) {
        const data = await response.json();
        const text = data?.choices?.[0]?.message?.content?.trim();
        if (text) {
          await log("ema", "ok", started, model);
          return text;
        }
      }
      await log("ema", "error", started, model, `HTTP ${response.status}`);
    } catch (error) {
      await log(
        "ema",
        "error",
        started,
        process.env.AI_MODEL || "deepseek-chat",
        error instanceof Error ? error.message : "provider failed",
      );
    }
  }

  // Honest fallback: the same verified record, without calling a model.
  const q = question.toLowerCase();
  await log("ema", "fallback", started);
  if (/attendance|percent|75/.test(q)) {
    return stats?.percentage == null
      ? "No attendance has been recorded for you yet, so there is no percentage to report."
      : `Your attendance is ${Number(stats.percentage).toFixed(2)}% (${stats.sessions_attended} of ${stats.sessions_held} sessions). The threshold is 75%${stats.below_threshold ? ", so you are currently below it" : ""}.`;
  }
  if (/leave|medical|absent/.test(q)) {
    return leave
      ? `Your latest leave request (${leave.from_date} to ${leave.to_date}) is ${leave.status}. You can attach or review documents on the Leave page.`
      : "You have not submitted a leave request yet. Use the Leave page to submit one with a PDF document.";
  }
  if (/certificate|marksheet|download|document/.test(q)) {
    return "Open Leave & documents: use Download enrolment certificate or Download marksheet for a live PDF. For leave, download /forms/leave-request.pdf, fill it, then upload the signed PDF on the same page.";
  }
  if (/holiday|vacation|calendar/.test(q)) {
    return "The official ZZU calendar is on the Routine page: semester 7 Sep 2026 to 15 Jan 2027, National Day 1–7 Oct 2026, New Year holiday 1–3 Jan 2027, winter vacation 18 Jan–21 Feb 2027.";
  }
  return "I can answer from your record: ask about your attendance percentage or your latest leave request. For anything else, please check Notices or ask your teacher.";
}

async function log(
  kind: "ema",
  status: "ok" | "fallback" | "error",
  started: number,
  model?: string,
  error?: string,
) {
  const { createClient } = await import("@/lib/supabase/server");
  const supabase = await createClient();
  await supabase.from("ai_requests").insert({
    kind,
    model,
    status,
    error,
    latency_ms: Date.now() - started,
  });
}
