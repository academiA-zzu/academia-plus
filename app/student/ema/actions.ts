"use server";

import { requireRole } from "@/lib/auth";
import { formatPercent } from "@/lib/percent";
import {
  formatChina,
  semesterWeek,
  todayClasses,
  type ScheduleRow,
} from "@/lib/student";
import {
  zzuCalendar,
  zzuCoursePlan,
  zzuPassedCredits,
  zzuPlanCourses,
  zzuRequiredCredits,
  zzuSchedule,
  zzuTakingCredits,
} from "@/lib/zzu-data";

/**
 * EMA answers from the student's own record first. When a DeepSeek key is
 * configured, the model is given only that verified record and is told to
 * refuse anything outside it. Without a key, the same record is answered by
 * rules. Either way EMA never invents an attendance figure, a grade or a date.
 */
export async function askEma(question: string) {
  const { supabase, user, profile } = await requireRole("student");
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
      : `Attendance ${formatPercent(stats.percentage)}% (${stats.sessions_attended} of ${stats.sessions_held} sessions), threshold 75%.`;
  const leaveText = leave
    ? `Latest leave ${leave.from_date} to ${leave.to_date}: ${leave.status}.`
    : "No leave requests.";

  // University context: the official ZZU timetable and calendar, so EMA can
  // answer "when is my next class" or "when is the holiday" from real data.
  const now = new Date();
  const today = todayClasses(zzuSchedule as ScheduleRow[], now);
  const week = semesterWeek(now);
  const nowText = formatChina(now, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const todayText =
    today.length === 0
      ? "No classes scheduled today."
      : today
          .map(
            (c) =>
              `${c.classes?.code} ${c.classes?.name}, ${c.start_time.slice(0, 5)}–${c.end_time.slice(0, 5)}, room ${c.room ?? "TBA"}`,
          )
          .join("\n- ");

  const events = zzuCalendar
    .map(
      (e) => `${e.title}: ${e.starts_on}${e.ends_on ? ` to ${e.ends_on}` : ""}`,
    )
    .join("\n- ");

  const planText = zzuPlanCourses
    .map(
      (c) =>
        `${c.name} (${c.credit} credits, semester ${c.semester}, ${c.status === "taking" ? "taking now" : c.status === "completed" ? "completed" : "not yet taken"})`,
    )
    .join("\n- ");

  const universityContext = `University: Zhengzhou University (main campus, 100 Science Avenue).
China Standard Time right now: ${nowText} (teaching week ${week}).
Today's classes:
- ${todayText}
Official academic calendar:
- ${events}
Programme: ${zzuCoursePlan.programme}, ${zzuRequiredCredits} required credits, ${zzuPassedCredits} completed, ${zzuTakingCredits} in progress. Currently in semester 5 of 8.
Course checklist:
- ${planText}`;

  const quizText = (quizzes ?? []).length
    ? (quizzes ?? [])
        .map((quiz) => {
          const attempt = attempted.get(quiz.id);
          return `${quiz.title}: ${
            attempt?.submitted_at
              ? `submitted, score ${attempt.score}`
              : "not attempted"
          }${quiz.closes_at ? `, closes ${formatChina(quiz.closes_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })} (China time)` : ""}`;
        })
        .join("\n- ")
    : "No published quizzes right now.";

  const downloadGuide = `Student documents available now:
- Enrolment certificate: /student/documents/certificate (PDF download)
- Marksheet: /student/documents/marksheet (PDF download)
- Official leave form: /forms/leave-request.pdf (download, fill, then upload the signed PDF on the Leave page)
Course plan page: /student/course-plan
Routine and calendar: /student/routine
Guide the student step by step to these pages when they ask how to download a certificate, marksheet or leave form.`;

  const key = process.env.AI_API_KEY;
  if (key) {
    try {
      const base = process.env.AI_BASE_URL || "https://api.deepseek.com";
      const model = process.env.AI_MODEL || "deepseek-chat";
      const controller = new AbortController();
      const timeout = setTimeout(
        () => controller.abort(),
        Number(process.env.AI_TIMEOUT_MS ?? 8000),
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
          temperature: 0.25,
          max_tokens: 320,
          messages: [
            {
              role: "system",
              content:
                "You are EMA, the campus assistant inside AcademiA+ at Zhengzhou University. You are talking to " +
                (profile.full_name ?? "a student") +
                ". Speak warmly and plainly, like a helpful senior student at the department office: short paragraphs, no headings, no tables, no emoji, at most 140 words. Use British English. Answer only from the verified student record and official university information given. You may explain what a date, rule or status means. Never invent numbers, dates, grades, rooms, policies, fees or deadlines. If something is not in the provided information, say you cannot verify it and name the page where the student can check (Attendance, Routine, Notices, Leave, Results, Course plan). Never claim to have performed an action; you can only explain and point to pages.",
            },
            {
              role: "user",
              content: `Verified student record:
- ${attendance}
- ${leaveText}
- Quizzes and exams:
- ${quizText}

Official university information:
${universityContext}

${downloadGuide}

Student question: ${question}`,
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
  const q = question.toLowerCase().trim();
  await log("ema", "fallback", started);

  if (/^(hi|hey|hello|good (morning|afternoon|evening))\b/.test(q)) {
    const first = (profile.full_name ?? "there").split(/\s+/)[0];
    return `Hello ${first}. I can check your attendance, today's classes, the academic calendar, quizzes, leave, results and your course plan. What would you like to know?`;
  }
  if (/who are you|what can you do|help me|how do you work/.test(q)) {
    return "I am EMA, the campus assistant. I answer from your own record — attendance, leave, quizzes, results and your course checklist — plus the official Zhengzhou University timetable and calendar. Ask about today's classes, the next holiday, your attendance percentage, or how to download a certificate.";
  }
  if (/next class|today.*class|class.*today|timetable|routine/.test(q)) {
    if (today.length === 0) {
      return `There are no classes scheduled for today. Your full week is on the Routine page, and the next class appears at the top with a countdown. (Teaching week ${week}.)`;
    }
    return `Today you have ${today.length} ${today.length === 1 ? "class" : "classes"}: ${today
      .map(
        (c) =>
          `${c.classes?.code} at ${c.start_time.slice(0, 5)}${c.room ? ` in ${c.room}` : ""}`,
      )
      .join(
        "; ",
      )}. The Routine page has the countdown and a reminder 30 minutes before class.`;
  }
  if (/attendance|percent|75|present|absent/.test(q)) {
    return stats?.percentage == null
      ? "No attendance has been recorded for you yet, so there is no percentage to report."
      : `Your attendance is ${formatPercent(stats.percentage)}% (${stats.sessions_attended} of ${stats.sessions_held} sessions). The threshold is 75%${stats.below_threshold ? ", so you are currently below it. Attend the next sessions or submit a leave request with a PDF" : ""}.`;
  }
  if (/leave|medical|absent note/.test(q)) {
    return leave
      ? `Your latest leave request (${leave.from_date} to ${leave.to_date}) is ${leave.status}. You can attach or review documents on the Leave page.`
      : "You have not submitted a leave request yet. Download the official form from /forms/leave-request.pdf, fill it, then upload the signed PDF on the Leave page.";
  }
  if (/certificate|marksheet|download|document|transcript/.test(q)) {
    return "Open Leave & documents. “Enrolment certificate” and “Marksheet” download a live PDF immediately; the leave form is /forms/leave-request.pdf, which you fill and upload back on the same page.";
  }
  if (/holiday|vacation|calendar|semester|exam week/.test(q)) {
    return `Teaching week ${week} of the autumn semester (7 Sep 2026 – 15 Jan 2027). Holidays: Mid-Autumn 25–27 Sep 2026, National Day 1–7 Oct 2026, New Year 1–3 Jan 2027, winter vacation 18 Jan–21 Feb 2027. Review and examinations are weeks 18–19. The full calendar is on the Routine page.`;
  }
  if (/quiz|test|exam/.test(q)) {
    return (quizzes ?? []).length
      ? `Open quizzes: ${(quizzes ?? [])
          .map(
            (quiz) =>
              `${quiz.title}${quiz.closes_at ? ` closes ${formatChina(quiz.closes_at, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}` : ""}`,
          )
          .join(
            "; ",
          )}. The Quiz page shows what you have attempted and your score.`
      : "No quiz is published for your classes right now. When a teacher opens one it appears on the Quiz & exam page with its closing time.";
  }
  if (/course|credit|programme|plan/.test(q)) {
    return `${zzuCoursePlan.programme}: ${zzuRequiredCredits} required credits, ${zzuPassedCredits} completed and ${zzuTakingCredits} in progress. You are in semester 5 of 8. Your checklist on the Course plan page lists every course and its credit value.`;
  }
  if (/result|grade|gpa|score/.test(q)) {
    return "Results are shown only when the university publishes them — nothing is generated or guessed. Open Results to see what is published, and you can download the marksheet PDF from there.";
  }

  return "I could not verify that from your record. I can help with attendance, today's classes, holidays, quizzes, leave, results and your course plan — or you can check Notices for anything your teacher has published.";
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
