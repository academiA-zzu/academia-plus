# AcademiA+ — Work Assignment (5 people, equal load)

**Leader:** Nakhkhottro Mustafi (Project Manager)
**Window:** 25 November → 20 December 2026
**Rule:** every task below has one owner. A task with two owners belongs to nobody.

---

## 0. How the work was divided

Three rules decided every assignment:

1. **One vertical per person.** Each person owns database → API → UI → tests for their
   module. Nobody waits for another person to finish their half.
2. **Equal hours, not equal task counts.** Every person carries **48 hours**, about
   12 hours per week, on top of lectures. The totals are printed below so the split can be
   checked, not just claimed.
3. **Every task has a reviewer who is not the owner.** Code is merged only after a second
   person has read it. This is also how knowledge stays spread across five people instead of
   one.

| Person | Module | Hours |
|---|---|---|
| NK | Auth, roles, deployment, integration | 48 h |
| Fahim | Attendance engine, quizzes | 48 h |
| Siam | Notices, forms, uploads, documentation | 48 h |
| Kenza | AI services, QA | 48 h |
| Akib | Design system, all dashboards | 48 h |
| **Total** | | **240 h** |

---

## 1. Work distribution calendar

| Date | Handed out |
|---|---|
| **25 Nov** | NK-1 (repo), NK-2 (Supabase) — everyone else waits on the schema |
| **26 Nov** | Schema frozen → Fahim FA-1, Siam SI-1, Akib AK-1, Kenza KE-1 start |
| **27 Nov** | NK-3 (auth) |
| **30 Nov** | **Milestone M1** — three roles log in on the live URL |
| **1 Dec** | Fahim FA-2, Siam SI-2, Akib AK-3 |
| **3 Dec** | Siam SI-3, Akib AK-4 |
| **4 Dec** | Fahim FA-3 |
| **5 Dec** | Siam SI-4 |
| **6 Dec** | Fahim FA-5 |
| **7 Dec** | **Milestone M2** — the full manual workflow works |
| **8 Dec** | Kenza KE-3, Fahim FA-4, Siam SI-5, Akib AK-5 |
| **10 Dec** | Kenza KE-4 |
| **11 Dec** | Kenza KE-5a/5b — duplicate hashes and metadata forensics |
| **12 Dec** | Kenza KE-5c/5d — consistency rules and the teacher's flag view (KE-6 cut) |
| **14 Dec** | **Milestone M3** — every feature live, every AI feature has a fallback |
| **15 Dec** | Kenza KE-7 (QA), Fahim FA-6, Akib AK-7, Siam SI-6 |
| **16 Dec** | NK-6 (security) |
| **18 Dec** | Bug-fix day, everyone |
| **19 Dec** | Demo rehearsal + backup video |
| **20 Dec** | Submission |

---

## 2. NK — Leader: auth, roles, deployment

### NK-1 · Repository and rules — 26 Nov · 4 h

Create a **private** repository `academia-plus` and invite all five. Protect `main` so nobody
can push to it directly. Write `README.md` with the branch names, the PR rule and the module
owners.

**Status 1 Dec:** organization created at `github.com/academiA-zzu` (GitHub strips the `+` from
the login but keeps it in the display name `academiA+-zzu`). Repository moved into the
organization: `github.com/academiA-zzu/academia-plus`, private, two commits pushed.
`AsiburRahmanSiam` and `fahimclaude-byte` have accepted; `kenza-fadel` and `akib307` are still
pending.

**Correction, recorded so it is not repeated:** branch protection and rulesets on a **private**
repository require GitHub Pro even inside a free organization. The earlier assumption that an
organization makes it free was wrong. Resolved on 1 Dec by making the repository **public**,
which makes protection free and also lets the teacher read the history, the issues and the pull
requests without being invited.

**Protection now active on `main`:** pull request required, one approving review, stale reviews
dismissed on new commits, force pushes blocked, deletion blocked. Administrators can bypass, and
that bypass is reserved for emergencies — a feature never reaches `main` that way.

**Because the repository is public:** no real student number, no personal email, no key. The
demo seed uses placeholder numbers `202480090001`–`202480090003`.

**Why an organization:** if the repo owner is one person, losing that account stops all five.
An organization removes that single point of failure. A repository can be transferred later
without losing history, so the build is not blocked on this.

**Done when:** five people have accepted the invite, `main` is protected, README is visible.

### NK-2 · Supabase project and schema — 25–26 Nov · 8 h

Create the Supabase project, run `db/schema.sql`, create the private storage bucket
`documents`, then run `db/seed.sql`. Put the URL and anon key in Vercel environment variables.
The service-role key never leaves Supabase and never appears in any file.

**Why:** every other person builds against this database. If the schema moves after 26 Nov,
five branches break at once.

**Done when:** `select * from attendance_stats` returns three students with 50.00 %, 100.00 %
and 75.00 %, and each of the five can open the project in the Supabase dashboard.

### NK-3 · Authentication and three roles — 27–30 Nov · 12 h

Login page, sign-up disabled (accounts are created by the administrator), password reset,
session handling, and a server-side check on **every** protected route. Three roles:
student, faculty, admin. After login each role lands on its own dashboard.

The critical detail: hiding a button in the interface is not security. The server must refuse
the request even when the request is typed by hand.

**Why:** this is the foundation the other four build on, and it is the first thing the teacher
will test by trying to open another role's URL.

**Done when:** logging in as a student and manually typing `/admin` returns a denial, not a
page. Guest visiting `/student` is redirected to login.

### NK-4 · Application shell — 1–2 Dec · 4 h

Navigation, user menu, page layout, loading skeleton, error page, 404 page, and the shared
`lib/supabase` client helpers (browser and server).

**Done when:** every page has a consistent header, every slow page shows a skeleton instead of
a blank screen, and an error shows a readable message rather than a stack trace.

### NK-5 · Integration and deployment — 8–9 Dec · 6 h

Merge the four branches in a fixed order (Fahim → Siam → Akib → Kenza), resolve conflicts, and
keep a working deploy after every merge. Confirm the AI keys are only on the server.

**Why:** integration is where student projects usually die. Doing it on 8 Dec instead of 19 Dec
leaves a week to fix what breaks.

**Done when:** `main` deploys successfully and all features work on the live URL, not only on
`localhost`.

### NK-6 · Security hardening — 16 Dec · 6 h

Audit Row Level Security on all 17 tables, scan the repository for secrets, add rate limits to
the AI endpoints and the attendance endpoint, and confirm documents are reachable only through
short-lived signed URLs.

**Done when:** a student account cannot read another student's attendance, leave request or
document, proven by trying it.

### NK-7 · Leader duties — daily · 8 h total

- 10-minute standup every night: what you finished, what you are on, what is blocking you
- keep the GitHub Projects board current (one issue per task below)
- unblock people within 24 hours — that is the leader's real job
- review Fahim's pull requests
- keep the SPM and SRE documents in step with what is actually built

---

## 3. Fahim — Attendance engine and quizzes

### FA-1 · Attendance data layer — 26–27 Nov · 6 h

Server functions for: create a session, open it, close it, mark a student manually, and read a
class's attendance. Plus the percentage calculation and a function returning every student
below 75 %.

**Done when:** a script can create a session, mark three students, close it, and read back the
correct percentages.

### FA-2 · Rotating code and student check-in — 1–4 Dec · 14 h

The teacher opens a session and a **6-digit code** appears, generated on the server. The code
**changes every 30 seconds** and the whole window closes after **2 minutes**. The database
stores only a hash of the code, never the code itself.

Student flow: enter the code → server checks the hash, the expiry and the session status →
one row is written. A second attempt is rejected by the unique constraint on
`(session_id, student_id)`.

**Why the rotation matters:** a fixed code gets screenshotted and shared in the class group
chat within a minute. A rotating code makes a screenshot expire before it can be used.

**Done when:** an old code is rejected, a duplicate check-in is rejected, and a check-in after
two minutes is rejected — all three tested and shown in the demo.

### FA-3 · Alert, duplicates and device log — 4–6 Dec · 8 h

Wire the 75 % threshold into the student and faculty views. Capture a device hash and IP on
every check-in. The `attendance_flags` trigger already raises a flag when one device marks two
different students in the same session; surface those flags on the teacher's screen.

**Done when:** a student at 74 % sees a red alert, and marking two students from one browser
produces a visible flag for the teacher.

### FA-5 · Teacher live list and manual override — 6–7 Dec · 5 h

The teacher's attendance screen: who is present, who is missing, refreshed while the session
is open. Manual mark and correct, with an entry written to `audit_log`.

**Done when:** the teacher can close a session with three students marked and see exactly those
three, plus a correction recorded with the person who made it.

### FA-4 · Quiz module — 8–10 Dec · 10 h

Teacher creates a quiz with questions and marks; the quiz opens and closes on a timetable;
students answer once; the score is calculated automatically; the teacher sees all attempts.

**Done when:** a student submits a 3-question quiz and receives a correct score, and a second
submission is refused.

### FA-6 · Tests and performance — 15–17 Dec · 5 h

Unit tests for the percentage calculation (0 % attendance, 100 %, a late arrival, an excused
absence), plus index checks on the attendance queries.

**Done when:** the test suite passes and the attendance page loads in under one second with 70
students.

---

## 4. Siam — Notices, forms, uploads, documentation

### SI-1 · Notice data layer — 26–27 Nov · 6 h

Create, read, list by class, pin, and delete a notice. Server functions only; the interface
comes next.

**Done when:** a script can publish a notice to a class and read it back.

### SI-2 · Notices and read receipts — 1–3 Dec · 9 h

Faculty screen to write and publish a notice. Student screen to see notices, newest first, with
pinned items on top. Opening a notice writes a row into `notice_reads` — that row is the read
receipt. Faculty see "38 of 70 have read it" and can open the list of who has not.

**Why it matters:** this replaces the current guesswork about whether a notice in a chat group
was actually seen, and it is one of the strongest things to show a teacher.

**Done when:** the teacher publishes once, the student reads it, and the teacher's screen goes
from "37 of 70" to "38 of 70" without a refresh.

### SI-3 · Leave requests — 3–5 Dec · 9 h

Student form: type (medical, personal, official), from date, to date, reason, and file
attachment. Validation: end date cannot be before start date. Faculty screen: pending list,
approve, reject, ask for more information, with a note. The student sees the status change.

**Done when:** a full round trip works — submit, review, decide, and the student sees the
decision.

### SI-4 · Private file upload — 5–7 Dec · 9 h

Upload to the private `documents` bucket. Validate file type (PDF, JPG, PNG) and size before
upload, compress on the client, store a SHA-256 hash to catch duplicate uploads, and display
the file through a **signed URL that expires in 60 seconds**.

**Why:** a medical certificate is sensitive. A public URL is a data leak that a teacher will
notice immediately.

**Done when:** a copy of the file URL pasted into a different browser after one minute stops
working.

### SI-5 · Activity records — 8–9 Dec · 7 h

Student adds an activity (competition, workshop, departmental event) with evidence; faculty
verifies it; the verified record appears on the student's dashboard.

**Done when:** a student adds an activity, the faculty verifies it, and the badge changes on
the student side.

### SI-6 · Documentation and report — 15–20 Dec · 8 h

A short user guide (5 pages: how to log in, take attendance, publish a notice, submit leave),
test evidence, and the SPM report sections that describe what was actually built.

**Done when:** a person who has never seen the system can take attendance using only the guide.

---

## 5. Kenza — AI services and QA

### KE-1 · AI service foundation — 26–28 Nov · 6 h

One server-side module every AI feature uses: provider client, 5-second timeout, one retry,
error handling, and a row written into `ai_requests` for every call (kind, tokens, latency,
status). Plus the rule-based fallback answer set for the ten most common student questions.

**Why the fallback exists:** the AI provider will fail at some point, possibly during the demo.
A system that degrades gracefully looks professional; a system that shows an error does not.

**Done when:** disabling the API key still returns a useful answer and logs `fallback`.

### KE-2 · Test suite and AI evaluation set — 1–7 Dec · 7 h

Write the test cases now, before the features exist, so week 4 is execution rather than
invention. Cover: three roles × every screen, permission tests (student trying to open the
faculty URL), mobile viewport, empty states, and edge cases (a class with no sessions, a
student with 0 % attendance).

Also build an evaluation set for AI quality: 20 real student questions with the correct
answer, so EMA can be scored rather than guessed at.

**Done when:** the test matrix exists as a document with a pass/fail column, and the 20
questions have known answers.

### KE-3 · EMA assistant — 8–10 Dec · 10 h

Student asks a question in natural language. The server identifies the intent (my attendance,
next deadline, how many classes can I miss, where do I submit leave), runs the correct database
query **on the server**, and returns an answer in plain language. The AI writes the sentence;
the database supplies the fact.

**The rule that keeps it honest:** the AI never invents a number. Every figure in an answer
comes from a query.

**Done when:** "what is my attendance?" returns the exact percentage shown on the dashboard,
and an unanswerable question returns the fallback text instead of a made-up answer.

### KE-4 · Notice summariser — 10–11 Dec · 6 h

Takes a long notice and returns three or four key points. The summary is stored in
`notices.ai_summary` and cached — it is generated once, not on every page load, which also
keeps the API bill near zero. The summary is labelled "AI-generated" and the faculty member
can edit it before publishing.

**Done when:** a 400-word notice produces four usable points, and editing the summary before
publishing keeps the edited version.

### KE-5 · Document integrity pre-check — 11–13 Dec · 13 h

Five checks, four of them deterministic, all of them explainable to an examiner. Full design in
`docs/document-integrity.md`.

| Sub-task | What it does | Hours |
|---|---|---|
| KE-5a | SHA-256 duplicate detection + PDF/image metadata forensics | 4 |
| KE-5b | Perceptual hash, catches the same certificate re-photographed or cropped | 3 |
| KE-5c | Date, name and issuer consistency against the leave request | 4 |
| KE-5d | Risk score, reasons list, approve/reject/ask-for-clearer-copy | 2 |

**The hard rule:** the system flags with reasons; the teacher decides. It never approves, never
rejects, and never claims a stamp is genuine — it only records whether a stamp is present and
legible.

**Done when:** a reused certificate is flagged as `duplicate_file`, a Photoshopped PDF is flagged
by its producer tag, and a certificate dated outside the requested range is flagged — and in all
three cases the teacher can still approve with a note.

### KE-6 · Attendance risk view — deferred to v2.0 · 0 h

Cut on 1 Dec to fund the document integrity checks. The arithmetic itself is simple
(percentage, sessions left, sessions needed), but it belongs on the faculty dashboard that Akib
is already building, and the demo does not need a second view of the same percentage.

If time appears in week 4, it is a two-hour addition, not a new module.

**No hours are assigned to this task in v1.0.**

### KE-7 · QA execution and sign-off — 15–19 Dec · 6 h

Run the week-2 test matrix. Report each failure as a GitHub issue with steps to reproduce, a
screenshot and a severity. Re-test after fixes. Produce the final test report.

**Done when:** every Must Have requirement has a pass, and every open bug is either fixed or
listed with a reason.

---

## 6. Akib — Design system and dashboards

### AK-1 · Design system — 26–28 Nov · 8 h

Colours, type scale, spacing, and the components every screen reuses: button, input, card,
table, badge, modal, toast, empty state. Zhengzhou University branding applied consistently —
logo, the university's blue, real photographs for the landing page.

**Why first:** if each person builds their own buttons, the final product looks like five
different websites stapled together. One component library is what makes it look professional.

**Done when:** a `components/` folder exists with every component documented in a single page,
and the other four use it instead of writing their own.

### AK-2 · Landing page and login — 28–30 Nov · 6 h

The public page: what AcademiA+ does, three role cards, and a login form. This is the first
screen the teacher sees, so it sets the impression for everything after it.

**Done when:** the page loads in under two seconds, looks correct on a phone, and the login
form handles a wrong password with a clear message.

### AK-3 · Student dashboard — 1–3 Dec · 9 h

One screen answering the three questions a student actually has: **what is my attendance**
(a ring or bar against 75 %), **what is new** (notices, unread first), **what do I have to do**
(pending leave, upcoming quiz, activities). Below the threshold the ring turns red with a clear
warning.

**Done when:** a student can answer all three questions in under five seconds without scrolling
twice.

### AK-4 · Faculty console — 3–5 Dec · 8 h

Class list, the attendance screen (open session, live list, close), the notice composer, and
the leave review queue. Faculty are the least patient users: every action must be one click
from the class they are teaching.

**Done when:** a teacher can take attendance for a class in under 30 seconds from login.

### AK-5 · Admin console — 8–9 Dec · 6 h

User list with role change, class creation, and the audit log viewer. Admin is where the
"everything in one place" claim becomes visible.

**Done when:** an admin can promote a student to faculty and the change is visible in
`audit_log`.

### AK-6 · AI result surfaces — 10–12 Dec · 6 h

Where AI output appears: the summary card under a notice, the "flagged" badge on a leave
request, the risk list on the faculty screen, and the EMA chat window. Each must show clearly
that the content is AI-generated and that a human decided.

**Done when:** every AI surface is visually distinct from ordinary content and never looks like
a system decision.

### AK-7 · Responsive and accessibility — 15–16 Dec · 5 h

Check every screen at phone width, fix overflow, add labels to inputs, ensure keyboard
navigation works and colour contrast passes.

**Done when:** all screens usable on a 390-pixel-wide phone, and every image has alt text.

---

## 7. What "best quality" means here — measurable

| Dimension | The bar |
|---|---|
| **No broken flows** | every Must Have requirement passes on the live URL, tested by a second person |
| **Permissions** | a student cannot reach faculty or admin data, proven by trying |
| **Honest AI** | every number in an AI answer comes from the database; every AI feature has a tested fallback |
| **Consistency** | one component library, no screen with its own buttons |
| **Speed** | any page under 1 second with 70 students of data |
| **Empty states** | a new class with no data shows a helpful message, never a blank page |
| **Errors** | a failure shows a readable sentence, never a stack trace |
| **Docs** | someone who has never seen the system can use the guide unaided |

---

## 8. Rules that keep it equal and honest

1. One owner per task. If two people touch it, the task is split again.
2. Every pull request gets a review from someone who is not the owner.
3. Nobody merges their own work.
4. Blocked for more than 2 hours? Say so in the group. The leader's job is to unblock.
5. New idea during the build? It goes on the v2.0 list — not into this build.
6. `main` must always run. A broken `main` stops four other people.
7. Every task ends with evidence: a screenshot, a passing test, or a database row.
