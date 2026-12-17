# Report chapters — ready for Overleaf

**Prepared for:** Asibur Rahman Siam (Business Analyst & Documentation Lead)
**How to use:** each section below is written from the deployed system, not from
the plan. Paste it into the Overleaf project, then add the evidence files listed
at the end. Anything the system does not do is stated as a limitation rather than
hidden.

---

## 1. Introduction

Students at Zhengzhou University handle attendance, timetables, notices, leave
evidence and results in separate places, and reach a teacher only in person or in
a class-wide chat group. Small problems stay invisible: a student drifting below
the 75 % attendance rule, a notice nobody actually read, a medical certificate
lost in a chat thread.

AcademiA+ puts these records in one responsive web application with three roles —
student, faculty and administrator — over a single Supabase Postgres database. It
is live on Vercel and covers attendance with a rotating class code, the weekly
routine, notices with read receipts, leave with private evidence, quizzes,
results, the degree course plan, identity documents, campus directions, private
student–teacher messages and an assistant (EMA) that answers from the student's
own record.

The design rule throughout is that no academic data is invented. Results, course
plans and building records stay empty until the university supplies them, and the
interface says so.

## 2. Objectives and scope

**Objectives**

1. One login for the whole academic day.
2. Honest attendance: a six-digit code generated on the server every 30 seconds,
   a two-minute check-in window, one row per student, and a 150 m geofence that
   flags rather than silently rejects.
3. Early warning: a student below 75 % is visible to themselves and to their
   teacher before the examination rule bites.
4. Direct, private contact between a student and the teacher of a class.
5. Explainable automation: every AI feature has a tested fallback and never
   supplies a number the database did not provide.

**In scope:** the three role areas, the modules above, five interface languages
with right-to-left Arabic, responsive layout, and an installable web app.

**Out of scope:** native iOS/Android applications (FR-W02), grades or building
coordinates not supplied by the university, and SMS one-time-password sign-in,
which the authentication provider does not support.

## 3. System design

The application uses Next.js 15 (App Router) with React 19, TypeScript and
Tailwind CSS. Data, authentication and file storage are Supabase; deployment is
Vercel with automatic redeployment on every push to `main`.

Authorisation is enforced twice. Every protected page and every server action
calls `requireRole()`, and Postgres Row Level Security decides which rows a
session may read or write. Hiding a button is never treated as a security
mechanism: a student who types `/faculty` or `/admin` is redirected before any
query runs.

The schema holds 23 business tables plus `rate_limit_events` and `support_messages`
(25 `create table` statements in the migrations), plus the `attendance_stats` view and the
`quiz_questions_public` projection. The full entity relationship diagram is in
`docs/erd.md`.

Pure domain rules are separated from the interface in `lib/attendance-core.ts`,
`lib/quiz-core.ts`, `lib/document-integrity.ts`, `lib/notice-summary.ts` and
`lib/uploads.ts`, so the server actions, the screens and the 101 unit tests share
one implementation.

## 4. Implementation notes by module

**Attendance.** The code is generated on the server with `node:crypto` and only a
SHA-256 hash is stored. It rotates every 30 seconds; the whole window closes
after two minutes. The unique constraint on `(session_id, student_id)` refuses a
second check-in. Device hash and IP are logged, and a trigger raises a
`same_device` flag when one browser marks two students. The teacher's console
shows the live list, closes the session, and records manual corrections in an
append-only audit log.

**Notices.** The composer generates four key points on request, with a
rule-based extractor when no AI key is configured. The teacher edits the points
before publishing; the edited text is stored once in `notices.ai_summary` and is
what students read. Opening a notice writes a read receipt, and a separate
faculty page lists exactly who has and has not read it.

**Leave and documents.** Evidence is PDF, JPEG or PNG up to 10 MB, validated on
the server by file signature, not by the browser's declared type. Large phone
photos are downscaled in the browser. Files live in a private bucket and are
opened only through a signed URL valid for 60 seconds.

**Document pre-check.** SHA-256 duplicate detection, a perceptual hash for
near-identical images, PDF producer/creator forensics, and a date-range check
produce a list of reasons and a risk score. The system never approves or rejects
a document and never claims a seal or signature is genuine; the teacher decides.

**Activities.** Students record competitions, workshops and departmental events
with evidence. Records are pending until a teacher verifies them, at which point
the teacher's id and the time are stored and the student's dashboard badge
changes.

**Quizzes.** Questions and the answer key stay in Postgres. Students read
questions through a projection without `correct_index`, and `submit_quiz()`
checks the timetable and roster, scores on the server and inserts exactly one
attempt.

**EMA.** One server-side AI client enforces a five-second timeout, one retry and
an `ai_requests` audit row. Every figure in an answer comes from a query; with no
key, or when the provider fails, a rule-based fallback answers from the same
verified record.

## 5. Security and privacy

Row Level Security is enabled on every table, and the isolation test is not left
as a claim. The twenty-two-check harness (`db/rls-harness.mjs`) runs it against
the live project with three real accounts (`kenza@`, `fahim@`, `siam@`) and the
publishable key only, so no `service_role` key is involved. On 15 December 2026
it reported **22 passed, 0 failed, 0 skipped of 22 scenarios**
(`docs/rls-report.md`). The five checks that used to skip were missing fixtures
rather than failures: four needed a second class the demonstration student has
not joined and one a student on nobody else's roster. Both now run against a
planted second class (`db/rls-fixture.mjs`) — a second teacher, one student who
is in that class only, a notice, a session, a quiz and a document — so "a class
they did not join" and "a student they do not teach" compare two real rows
instead of an empty table. `scripts/rls-table-sweep.mjs` read all 25 tables with
four identities: 22 passed, 0 failed, 3 shared tables empty
(`docs/rls-sweep.md`). Positive controls — a student reading their own profile
and attendance, a teacher reading their own class — keep an empty table from
making the report look green. The role test was done in a browser as well: a
student who types a staff URL lands back on `/student` for both `/faculty` and
`/admin` (`docs/test-evidence/student-faculty-denied-2026-12-14.png`).

Identity documents are owner-only; leave and activity evidence is readable only
by the teacher of the student's class. Storage files are served through
short-lived signed URLs, never permanent links. Location is read once at
check-in and no movement history is stored. The optional face check runs on the
device; only a match distance is recorded. API keys are read only in server
modules, and the public repository contains no personal student numbers, keys or
document images.

Rate limits protect EMA, notice summaries, leave, activities and check-in through
a Postgres counter function, so a serverless cold start cannot reset them.

## 6. Testing

One hundred and one unit tests in ten files cover attendance arithmetic including
the exact 75 % boundary and the absences a student can still afford, quiz scoring
and single-attempt rules, upload validation and magic-byte checks, document
metadata and duplicate flags, notice summary extraction, the migration
invariants, the translation dictionary, the mask that keeps an identity number
off the dashboard, the document labels and the browser-language parser.
`npm run typecheck` and `npm run build` are clean.

The execution plan is `docs/test-plan.md`, the role-by-screen matrix with
pass/fail columns is `docs/test-matrix.md`, and EMA quality is scored against 20
questions with known answers in `docs/ai-evaluation.md`, run once with the AI key
and once without it. Results are logged in `docs/qa-report.md`.

Status at the time of writing: on `main` (`0c74c8e`), on 17 December 2026,
`npm run typecheck` reports no errors and `npm test` reports 101 passing tests in
ten files, and the production build passes. The live browser run of 13 December
passed dashboard, notice, activity and EMA, and **failed** leave-evidence and
identity-scan upload because the `documents` bucket had no object policies; the
fix in `db/kenza-ai-documents.sql` has since been applied and verified on the
live project — on 14 December a leave PDF uploaded end to end (storage object and
`documents` row) and the record is kept in
`docs/test-evidence/leave-upload-2026-12-14.md`. The signed-URL check passed
(public 400; signed 200; 400 after 68 s). The AI provider check
(`scripts/check-ai.mjs`) passed in 306 ms and the application logged an
`ai_requests` row with status ok (839 ms). The 20-question EMA set was run twice
on 15 December: **20/20 with the key** and **20/20 without it**
(`docs/test-evidence/ema-eval-2026-12-15.md`); a separate run made during a live
class scored 18/20 and is recorded in Kenza's `docs/qa-report.md`. The live
attendance code (ST-04) was executed end to end on the local build with the real
database and the session was then removed
(`docs/test-evidence/st04-live-code-2026-12-15.md`); typing the signed code on the
deployed domain is still **pending**, because this network cannot reach it. The
15 December commit fixes the four findings of the first live QA run and measures
them at 390 px in `docs/test-evidence/mobile-and-rtl-2026-12-15.md`; the third
run's three findings (DEF-08, DEF-09 and DEF-10) are fixed in the 16 December
commit. Still **pending**: the identity-scan re-test and the final defect counts
in Kenza's `docs/qa-report.md` (due 19 December).

## 7. Project management

Work was split as one vertical per person across 240 hours: NK on auth, roles,
deployment and integration; Fahim on the attendance engine and quizzes; Siam on
notices, forms, uploads and documentation; Kenza on AI services and quality
assurance; Akib on the design system and dashboards.

Review by someone who is not the author is the rule in the work assignment. The
14 December merge of the attendance branch was pushed to `main` by the Project
Manager after a manual review of both conflicts. The repository is public so the
history and issues can be inspected. Remaining work after the revised proposal
was allocated with named deliverables and evidence, tracked in
`docs/fahim-proposal-tasks.md`.

## 8. Limitations and future work

- Proxy attendance cannot be made impossible in software; the rotating code, the
  two-minute window, one row per student and device/IP evidence raise its cost.
- The document pre-check raises reasons; it does not authenticate a certificate,
  run OCR, or verify a seal or signature.
- EMA explains and points to pages. It performs no action and invents no fact.
- Attendance risk forecasting was deferred to version 2.0 to fund the document
  integrity work.
- A native mobile wrapper and institution-wide reporting are future work.

## 9. Conclusion

AcademiA+ delivers the manual campus workflow end to end on a live URL with three
roles, and adds automation only where it stays explainable: a code that expires
before a screenshot can be shared, receipts that show who actually read a notice,
a document check that argues rather than decides, and an assistant that answers
from the record or says it cannot.

---

## Evidence to attach in Overleaf

| Figure | Source |
|---|---|
| ER diagram | `docs/erd.md` (Mermaid → PNG/SVG) |
| RLS results | `docs/rls-report.md`, generated by `node db/rls-harness.mjs` |
| Test results | `docs/qa-report.md`, `docs/test-matrix.md` |
| AI evaluation | `docs/ai-evaluation.md` with the recorded score |
| User guide screenshots | `docs/user-guide.md`, five flows |
| Backup evidence | `docs/backup-restore.md` plus the dump date |
| Economic figures | `docs/economic-feasibility.md`, filled by NK |
