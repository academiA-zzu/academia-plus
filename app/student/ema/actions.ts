"use server";

import { requireRole } from "@/lib/auth";
import { absencesAllowed, sessionsToRecover } from "@/lib/attendance-core";
import { callAi, logAiCall } from "@/lib/ai";
import { formatPercent } from "@/lib/percent";
import { rateLimitMessage, takeRateLimit } from "@/lib/rate-limit";
import {
  formatChina,
  semesterWeek,
  todayClasses,
  upcomingClasses,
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

  const limiter = await takeRateLimit(supabase, `ai:ema:${user.id}`, 60, 3600);
  if (!limiter.allowed) {
    return (
      rateLimitMessage(limiter, "EMA questions") ??
      "Too many questions. Try again later."
    );
  }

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
        .eq("status", "open")
    : { data: [] };
  const { data: attempts } = await supabase
    .from("quiz_attempts")
    .select("quiz_id, score, submitted_at")
    .eq("student_id", user.id)
    .order("submitted_at", { ascending: false });
  // One row per quiz: the most recent submission is the one a student means
  // when they ask what they scored.
  const attempted = new Map<
    string,
    { quiz_id: string; score: number | null; submitted_at: string | null }
  >();
  for (const attempt of attempts ?? []) {
    if (!attempted.has(attempt.quiz_id)) attempted.set(attempt.quiz_id, attempt);
  }
  const attemptIds = [...attempted.keys()];
  const { data: attemptedQuizzes } = attemptIds.length
    ? await supabase
        .from("quizzes")
        .select("id, title, total_marks")
        .in("id", attemptIds)
    : { data: [] as { id: string; title: string; total_marks: number | null }[] };
  const attemptsInOrder = (attemptedQuizzes ?? [])
    .map((quiz) => ({ quiz, attempt: attempted.get(quiz.id) }))
    .sort((a, b) =>
      (b.attempt?.submitted_at ?? "").localeCompare(
        a.attempt?.submitted_at ?? "",
      ),
    );
  const attemptText = attemptsInOrder.length
    ? attemptsInOrder
        .map(
          ({ quiz, attempt }) =>
            `${quiz.title}: scored ${attempt?.score ?? "not recorded"}${
              quiz.total_marks ? ` of ${quiz.total_marks}` : ""
            }${attempt?.submitted_at ? `, submitted ${formatChina(attempt.submitted_at, { day: "numeric", month: "short" })}` : ""}`,
        )
        .join("\n- ")
    : "No quiz attempt recorded.";
  const latestAttemptLine = attemptsInOrder.length
    ? attemptText.split("\n- ")[0]
    : null;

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

  // "When is my next class?" means the next class that has not started yet,
  // not the first row of today's list. A class already in progress is named
  // separately, so the two answers can never be confused.
  const upcoming = upcomingClasses(zzuSchedule as ScheduleRow[], now);
  const liveNow = upcoming.find((c) => c.start <= now && c.end >= now) ?? null;
  const nextAfterNow =
    upcoming.find((c) => c.start.getTime() > now.getTime()) ?? null;
  const nextText = nextAfterNow
    ? `${nextAfterNow.classes?.code} ${nextAfterNow.classes?.name} on ${formatChina(nextAfterNow.start, { weekday: "long", day: "numeric", month: "long" })} at ${nextAfterNow.start_time.slice(0, 5)}–${nextAfterNow.end_time.slice(0, 5)}, room ${nextAfterNow.room ?? "TBA"}`
    : "No further class in the next eight days.";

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
Next class after this moment: ${nextText}${liveNow ? ` (${liveNow.classes?.code} is in progress now and ends at ${liveNow.end_time.slice(0, 5)}.)` : ""}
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
- Official leave form: /forms/leave-request.pdf (download, fill, then upload the signed copy as PDF, JPEG or PNG on the Leave page)
Course plan page: /student/course-plan
Routine and calendar: /student/routine
Guide the student step by step to these pages when they ask how to download a certificate, marksheet or leave form.`;

  const effectiveQuestion = question.trim();
  const systemPrompt =
    "You are EMA, the campus assistant inside AcademiA+ at Zhengzhou University. You are talking to " +
    (profile.full_name ?? "a student") +
    ". Speak warmly and plainly, like a helpful senior student at the department office: short paragraphs, no headings, no tables, no emoji, at most 140 words. Use British English. Answer only from the verified student record and official university information given. You may explain what a date, rule or status means. Never invent numbers, dates, grades, rooms, policies, fees or deadlines. If something is not in the provided information, say you cannot verify it and name the page where the student can check (Attendance, Routine, Notices, Leave, Results, Course plan). Never claim to have performed an action; you can only explain and point to pages.";

  const call = await callAi({
    kind: "ema",
    maxTokens: 320,
    temperature: 0.25,
    messages: [
      { role: "system", content: systemPrompt },
      {
        role: "user",
        content: `Verified student record:
- ${attendance}
- ${leaveText}
- Quizzes and exams:
- ${quizText}
- Quiz attempts:
- ${attemptText}

Official university information:
${universityContext}

${downloadGuide}

Student question: ${effectiveQuestion}`,
      },
    ],
  });
  await logAiCall(supabase, user.id, "ema", call);
  if (call.status === "ok" && call.text) {
    return call.text;
  }

  // Honest fallback: the same verified record, without calling a model.
  const q = effectiveQuestion.toLowerCase().trim();

  if (/^(hi|hey|hello|good (morning|afternoon|evening))\b/.test(q)) {
    const first = (profile.full_name ?? "there").split(/\s+/)[0];
    return `Hello ${first}. I can check your attendance, today's classes, the academic calendar, quizzes, leave, results and your course plan. What would you like to know?`;
  }
  if (/who are you|what can you do|help me|how do you work/.test(q)) {
    return "I am EMA, the campus assistant. I answer from your own record — attendance, leave, quizzes, results and your course checklist — plus the official Zhengzhou University timetable and calendar. Ask about today's classes, the next holiday, your attendance percentage, or how to download a certificate.";
  }
  // Anything that asks EMA to act for the student is refused in plain words
  // before any other rule can answer it, so no keyword match can ever sound
  // like a promise to book, call or submit something.
  if (
    /^(can|could|would|will|please)\b/.test(q) &&
    /\b(book|reserve|call|phone|ring|contact|arrange|email|submit)\b/.test(q)
  ) {
    return "No — I cannot call, e-mail or book anything for you, and I cannot submit a form on your behalf. I can only explain what the record says and name the page to use. For a room or an appointment, contact the department office or your class teacher; for leave, submit the request yourself on the Leave page.";
  }
  // A correction is the teacher's job, and the system records who changed what.
  if (
    /\b(fix|correct|mistake|wrong|edit|change)\b/.test(q) &&
    /attendance|absent|mark|record/.test(q)
  ) {
    return "A teacher can correct a mark; I cannot change your record myself. Open the Attendance page to find the session in question, then ask your class teacher or the department office to correct it — the change is stored with who made it and when.";
  }
  // The record EMA receives holds counts, not session dates. Say that instead
  // of guessing which week an absence fell in.
  if (
    /absent (last|this) week|was i absent|missed (a|the|any) (class|session)|which sessions|session dates/.test(
      q,
    )
  ) {
    return stats?.percentage == null
      ? "No attendance has been recorded for you yet, so there is no week to check. The Attendance page lists every session with its date once your teacher marks one."
      : `The counts I can see are ${stats.sessions_attended} attended of ${stats.sessions_held} held (${formatPercent(stats.percentage)}%), not the dates, so I cannot say whether an absence fell in a particular week. The Attendance page lists each session with its date and status.`;
  }
  // "How many can I miss?" is arithmetic on the counts, so answer with the
  // arithmetic rather than an estimate.
  if (/how many.*(miss|skip)|can i (still )?miss|miss.*more|safe to miss/.test(q)) {
    if (stats?.sessions_held == null || stats.sessions_held === 0) {
      return "No session has been held yet, so there is no margin to work out. The Attendance page will show the count after the first session.";
    }
    const attended = stats.sessions_attended ?? 0;
    const held = stats.sessions_held;
    const allowed = absencesAllowed(attended, held);
    const needed = sessionsToRecover(attended, held);
    return needed > 0
      ? `You are on ${formatPercent(stats.percentage)}% (${attended} of ${held}). There is no free absence while you are below 75%: attending the next ${needed} ${needed === 1 ? "session" : "sessions"} in a row brings you back to the threshold. The Attendance page shows the same count.`
      : `You are on ${formatPercent(stats.percentage)}% (${attended} of ${held}), so you can miss ${allowed} more ${allowed === 1 ? "session" : "sessions"} while the number of sessions held stays at ${held}. Attend the rest and your figure holds. The Attendance page shows the same count.`;
  }
  if (/attach|upload|file|pdf|jpeg|png/.test(q)) {
    return "A request takes one file: PDF, JPEG or PNG, up to 10 MB. It is stored privately and opens through a link that expires after 60 seconds, so nothing is public. Download the form from /forms/leave-request.pdf, sign it, then upload it on the Leave page.";
  }
  if (/next (class|lecture|lesson)|when.*(class|lecture)|upcoming class/.test(q)) {
    if (!nextAfterNow) {
      return `No class is scheduled in the next eight days. Today is teaching week ${week}; the Routine page shows the full week and the countdown.`;
    }
    return `Your next class is ${nextAfterNow.classes?.code} ${nextAfterNow.classes?.name} on ${formatChina(nextAfterNow.start, { weekday: "long", day: "numeric", month: "long" })} at ${nextAfterNow.start_time.slice(0, 5)}–${nextAfterNow.end_time.slice(0, 5)}, room ${nextAfterNow.room ?? "TBA"}.${liveNow ? ` ${liveNow.classes?.code} is in progress now and ends at ${liveNow.end_time.slice(0, 5)}.` : ""} The Routine page has the same class with a countdown.`;
  }
  if (/today.*class|class.*today|timetable|routine/.test(q)) {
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
      : `Your attendance is ${formatPercent(stats.percentage)}% (${stats.sessions_attended} of ${stats.sessions_held} sessions). The threshold is 75%${stats.below_threshold ? ", so you are currently below it. Attend the next sessions or submit a leave request with evidence (PDF, JPEG or PNG)" : ""}.`;
  }
  if (/leave|medical|absent note/.test(q)) {
    const steps =
      "Download the official form from /forms/leave-request.pdf, fill it in, get it signed, then upload the signed copy (PDF, JPEG or PNG, up to 10 MB) on the Leave page with a reason and the dates.";
    const status = leave
      ? ` Your latest request (${leave.from_date} to ${leave.to_date}) is ${leave.status}.`
      : " You have not submitted a request yet.";
    if (/how|apply|form|medical|submit|start|need/.test(q)) {
      return `${steps}${status} I cannot submit it for you — it is your own request.`;
    }
    return leave
      ? `Your latest leave request (${leave.from_date} to ${leave.to_date}) is ${leave.status}. You can attach or review documents on the Leave page.`
      : "You have not submitted a leave request yet. Download the official form from /forms/leave-request.pdf, fill it, then upload the signed copy (PDF, JPEG or PNG) on the Leave page.";
  }
  if (/certificate|marksheet|download|document|transcript/.test(q)) {
    return "Open Leave & documents. “Enrolment certificate” and “Marksheet” download a live PDF immediately; the leave form is /forms/leave-request.pdf, which you fill and upload back on the same page.";
  }
  if (/holiday|vacation|calendar|semester|exam week|what week|which week/.test(q)) {
    return `Teaching week ${week} of the autumn semester (7 Sep 2026 – 15 Jan 2027). Holidays: Mid-Autumn 25–27 Sep 2026, National Day 1–7 Oct 2026, New Year 1–3 Jan 2027, winter vacation 18 Jan–21 Feb 2027. Review and examinations are weeks 18–19. The full calendar is on the Routine page.`;
  }
  // Exams are a calendar fact (weeks 18–19). The quiz rule below must not
  // answer "when are the exams" with "no quiz is open".
  if (/exam|examination/.test(q)) {
    return "Review and examinations are in weeks 18–19, 4–15 January 2027 — the window in the official calendar. Your own exam dates and rooms come from your course teachers or the Notices page; I cannot verify those, and teaching runs until 15 January 2027.";
  }
  // "What did I score?" is about the student's own attempts, not about which
  // quiz is open, so it is answered before the general quiz rule.
  if (
    /quiz|test/.test(q) &&
    /score|scored|mark|marks|grade|result|got|last/.test(q)
  ) {
    if (!latestAttemptLine) {
      return "No quiz attempt is recorded for you yet, so there is no score to report. The Quiz & exam page lists every quiz your teachers publish, and the stored score appears there after you submit.";
    }
    return `${latestAttemptLine}. ${attemptsInOrder.length > 1 ? `You have ${attemptsInOrder.length} quiz attempts in total; the Quiz & exam page lists the rest.` : "That is the score stored on your account."}`;
  }
  if (/quiz|test/.test(q)) {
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
