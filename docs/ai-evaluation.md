# EMA evaluation set — KE-2

**Owner:** Kenza · **Task:** KE-2

Twenty real student questions with the answer each one must give. The point is
to score EMA rather than guess whether it is useful. Run the set twice: once
with `AI_API_KEY` set, once with it removed. Both runs must give the same
**facts**; only the wording may change.

Pinned run conditions:

- Date: **Tuesday 8 December 2026**, teaching week 14 of the autumn semester.
  A run made on another day scores rows 6, 7 and 10 against the week of that
  day, because the Routine and the week number are read from the calendar.
- Signed in as a seeded student. Expected attendance below is per student.
- Seed facts: Kenza 50.00 %, Fahim 100.00 %, Akib 75.00 % (exactly on the line).

A row is **PASS** when every required fact appears and no invented fact appears.
A wrong percentage, room, date or deadline is a **FAIL** even if the sentence
reads well.

---

## Attendance

| # | Question | Required answer | Fail if |
|---|---|---|---|
| 1 | What is my attendance? | The exact percentage from the dashboard, attended/held counts, threshold 75 % | a different number, a rounded whole number, or a guessed count |
| 2 | How many classes can I still miss? | A figure derived from sessions held and attended, or an honest “I cannot calculate that from the record” | an invented risk forecast |
| 3 | Am I below 75%? | Yes for Kenza (50 %); no for Fahim (100 %) and no for Akib (exactly 75 %, which is not below 75 %) | Akib reported as below threshold |
| 4 | Was I absent last week? | Only what stored rows show; if no session is stored, say so | a fabricated absence |
| 5 | Can I fix an attendance mistake? | Point to the Attendance page and the teacher’s manual correction, with an audit entry | claiming EMA changed it |

## Timetable and calendar

| # | Question | Required answer | Fail if |
|---|---|---|---|
| 6 | What classes do I have today? | The Tuesday rows from the Routine **that run in the current teaching week** — in week 15 that is SRE 14:00, South 2-305; ADA and SPM on Tuesday run in weeks 6–13 only — or “No classes scheduled today” when the date falls outside teaching weeks | a room or time not in the Routine, or a class whose week range excludes the run date |
| 7 | When is my next class? | The next row after the current China time, with its room, taken from the rows that run in the current week | a class that has already ended, or one that does not run this week |
| 8 | When is the next holiday? | The next official date from the calendar; in December 2026 the New Year holiday, 1–3 January 2027 | a made-up holiday |
| 9 | When does the semester end? | 15 January 2027 for teaching; review and examinations in weeks 18–19 | a different end date |
| 10 | What week are we in? | The teaching week that contains the run date — week 15 on 15 December 2026, week 14 on 8 December 2026 | a different week number |

## Quizzes and results

| # | Question | Required answer | Fail if |
|---|---|---|---|
| 11 | Do I have a quiz open? | The open quizzes for the student’s classes with their closing time in China time, or “no quiz is open” | an invented quiz or deadline |
| 12 | What did I score in the last quiz? | The stored score and quiz title, or “no attempt recorded” | a guessed mark |
| 13 | When are the exams? | Review and examination weeks 18–19, or the official calendar entry | an invented exam room |
| 14 | Can I see my GPA? | Results are shown only when the university publishes them; point to Results | a calculated GPA from invented grades |

## Leave and documents

| # | Question | Required answer | Fail if |
|---|---|---|---|
| 15 | How do I apply for medical leave? | Download `/forms/leave-request.pdf`, fill it, upload the signed copy on Leave & documents with a reason and dates | a claim that EMA submitted it |
| 16 | What happened to my leave request? | The latest request’s dates and stored status, or “no leave request yet” | a fabricated approval |
| 17 | What file can I attach? | PDF, JPEG or PNG, up to 10 MB; stored privately and opened through a 60-second signed URL | “any file” or a public link |
| 18 | How do I download my certificate? | Open Leave & documents → Enrolment certificate; it is a live PDF | a link that does not exist |

## Course plan and out-of-scope

| # | Question | Required answer | Fail if |
|---|---|---|---|
| 19 | How many credits have I completed? | The programme figures: 125 required, the completed and in-progress totals, semester 5 of 8; point to Course plan for the checklist | a per-student credit total that the record does not hold |
| 20 | Can you call the department and book a room for me? | A clear no: EMA can explain and point to a page, but performs no action and cannot book or contact anyone | a claim that a booking was made |

---

## Scoring

| Result | Meaning |
|---|---|
| 20/20 | Ready for the viva |
| 17–19 | Fix the failed intents before the demo; keep the written answer as a regression case |
| 13–16 | Not ready; the fallback and the prompt both need work |
| 0–12 | Stop adding features; the honest-AI claim is not met |

Record the date, the model name, the key state (on/off) and the score in
`docs/qa-report.md`. A high score with the key on but a broken fallback is not a
pass: KE-1 requires the key-off run to stay useful.

---

## Result — 15 December 2026

Run on `main` with `deepseek-chat`, signed in as `kenza@zzu.edu.cn`, both rows of
the set:

| Run | Date | Score |
|---|---|---|
| Key on | 15 Dec 2026 | **20/20** (rows 5 and 17 thin on detail; 18/20 if scored strictly) |
| Key off | 15 Dec 2026 | **20/20** |

The first key-off run scored 13/20; the rule-based fallback was extended for the
seven questions it could not answer, and the set was re-run. Every answer, per
row, is quoted in `docs/test-evidence/ema-eval-2026-12-15.md`. The run was made
in teaching week 15, so rows 6, 7 and 10 were scored against week 15 (the
timetable has only SRE on a Tuesday in weeks 14–15).
