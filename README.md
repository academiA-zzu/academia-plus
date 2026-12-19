# AcademiA+

**Smart Campus Student Support System** — one platform for students, faculty and administrators.

|              |                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------- |
| Course       | Software Project Management (Dr. Hussain)                                                                |
| Team         | Nakhkhottro Mustafi (PM) · Asibur Rahman Siam · Kenza Fadel · Fahim MD Furkan Ahamed · Akibul Islam Imon |
| Build window | 25 November → 20 December 2026                                                                           |
| Stack        | Next.js (App Router) · TypeScript · Tailwind · Supabase (Postgres + Auth + Storage) · Vercel             |

---

## What it does

| Role        | Can                                                                                                                                                                              |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Student** | See attendance and the 75 % warning, read notices, submit leave with documents, add activity records, ask EMA questions, take quizzes                                            |
| **Faculty** | Open an attendance session with a rotating code, see the live list, publish notices and see read receipts, review leave requests, verify activities, build quizzes, view reports |
| **Admin**   | Manage users and roles, create classes, read the audit log                                                                                                                       |

AI features (EMA assistant, notice summary, document pre-check, attendance risk) are
assisted, never authoritative: every number comes from a database query, and a human makes
every decision.

---

## Signing in: three layers

The first screen (`/`) is only the name: `AcademiA+` rolls in letter by letter and the
whole word then breathes. Clicking it opens the sign-in at `/signin`, and a signed-in
person is sent straight to their dashboard instead. `/login` forwards to `/signin`, so old
links and the middleware's `?next=` keep working.

Refreshing a bare `/signin` goes back to `/`, so the welcome screen is always the way in;
the wordmark's own link carries `?from=welcome` and is let through, and a deep link such
as `/signin?u=zzu` keeps its address across a refresh.

The system is built for more than one university, so the sign-in asks three questions in
order, and each answer is checked on the server:

| Layer | Where       | Question                           | Enforced by                                                                  |
| ----- | ----------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| 1     | left panel  | Which university?                  | `lib/universities.ts` — the address must end in that university's domain     |
| 2     | right panel | Student, faculty or administrator? | Interface only; the dashboard is chosen from the role stored in the database |
| 3     | right panel | Email and password                 | Supabase Auth, plus the domain rule from layer 1                             |

All three layers are on one screen (`/signin`): search and pick a university on the left,
then the role and the credentials on the right. The choices travel in the address
(`/signin?u=zzu&role=student`), so a reload or a pasted link returns to the same step.

The role buttons are a courtesy, not a permission: a student who selects "Administrator"
still lands on `/student`, because `requireRole()` reads the profile row.

The password field has a **Show** button. It reveals the typed password for three seconds
and then hides it again on its own, so a typo can be checked without leaving the password
readable on a shared machine. Pressing Show again restarts the three seconds.

### Accounts are issued by the university, not self-registered

There is no student sign-up. `/setup` bootstraps a university's **first**
administrator and then refuses to run again; after that the administrator
registers every student and teacher from **People → Register** with their name,
roll number and university email, and hands over the credentials. Sign-in accepts
**either the university email or the roll number** — the ID is resolved to the
account email server-side and the same domain rule is applied to it.

A student can change their **profile photo**, but their name, roll number,
role, email, department and active flag belong to the registrar and their phone
number is updated by the faculty who teach them. The `guard_profile_fields`
trigger in `db/account-control.sql` (replaced by the stricter version in
`db/identity-access-correction.sql`) enforces this in Postgres.
Creating accounts needs `SUPABASE_SERVICE_ROLE_KEY` on the server; on a public
deployment the bootstrap page also requires `ADMIN_SETUP_KEY`. See
`docs/account-control.md`.

Adding a university is one entry in `lib/universities.ts` plus its accounts in Supabase —
no page changes. Ten universities are listed, and `db/create-university-students.mjs`
seeds two demo students for nine of them (password `AcademiA#2026`). Zhengzhou
University keeps the team's five real accounts instead of invented ones.

Picking a university puts that university's own colour crest behind the right-hand panel
(`public/universities/<slug>-emblem.webp`, all ten). It sits at 12 %, anchored low in the
panel and sized from the panel's width rather than its height, so the circle clears the
blue welcome band on a short window. The colours are the university's own — nothing is
inverted, tinted or redrawn. A
university added before its crest arrives falls back to a grey silhouette of its
wordmark, because white ink on white paper would be invisible.

---

## Repository layout

```
app/                 routes and pages
  (auth)/login
  student/  faculty/  admin/
components/          design system — one owner, everyone reuses it
lib/
  supabase/          browser and server clients
  ai/                EMA, summariser, document check
  attendance/        session engine, rotating code
db/
  schema.sql         run first, in the Supabase SQL editor
  seed.sql           run second, after creating the five auth users
docs/                SPM and SRE deliverables
```

---

## Branches

`main` is protected. Nobody pushes to it. Every change arrives through a pull request.

| Person | Branch             | Owns                                         |
| ------ | ------------------ | -------------------------------------------- |
| NK     | `nk/auth`          | Auth, roles, shell, deployment, security     |
| Fahim  | `fahim/attendance` | Attendance engine, rotating code, quizzes    |
| Siam   | `siam/notices`     | Notices, read receipts, leave, uploads, docs |
| Kenza  | `kenza/ai`         | EMA, summariser, document check, QA          |
| Akib   | `akib/ui`          | Design system, all dashboards                |

Merge order on integration day: **Fahim → Siam → Akib → Kenza**.

---

## Rules

1. One branch per person. Never commit to `main`.
2. Every pull request needs a review from someone who is not the author.
3. `main` must always run. A broken `main` blocks four other people.
4. One GitHub issue per work package — the WBS item and the issue share the same name.
5. Blocked for more than two hours? Say so in the group. Being stuck silently is the only real failure.
6. New idea during the build goes on a v2.0 list, not into this build.
7. **This repository is public.** No real student number, no personal email, no key, no
   screenshot of a real document. Demo data uses placeholder values.

---

## First run

```bash
cp .env.example .env.local        # then fill in the values from Supabase
npm install
npm run dev                       # http://localhost:3000
```

### Database

1. Supabase → **SQL Editor** → paste `db/schema.sql` → Run
2. Supabase → **Storage** → new bucket `documents`, **Private**
3. Supabase → **Authentication** → create the five users, then edit the email addresses at
   the top of `db/seed.sql`
4. Paste `db/seed.sql` → Run
5. Check: `select * from attendance_stats` should return 50.00 %, 100.00 % and 75.00 %

### Secrets

`SUPABASE_SERVICE_ROLE_KEY` and the AI key are **server-only**. They go in `.env.local`
locally and in Vercel environment variables in production. They never appear in a commit, a
screenshot or the README. A key that reaches the repository is treated as leaked and is
rotated the same day.

---

## Milestones

|     | Date   | Bar                                                        |
| --- | ------ | ---------------------------------------------------------- |
| M1  | 30 Nov | Live URL, three roles log in, schema frozen                |
| M2  | 7 Dec  | The whole manual workflow works end to end                 |
| M3  | 14 Dec | Every feature live; every AI feature has a tested fallback |
| M4  | 20 Dec | Tested, documented, demo rehearsed, submitted              |

---

## Documents

- `PLAN.md` — delivery plan, feature list, budget, risks
- `WORK_ASSIGNMENT.md` — every task, its owner, its hours and its acceptance test
- `docs/user-guide.md` — five-page guide: sign in, take attendance, publish a
  notice, submit leave, verify an activity
- `docs/test-matrix.md` — role × screen matrix with pass/fail columns
- `docs/ai-evaluation.md` — 20 student questions with the answer each one must give
- `docs/qa-report.md` — final test run, known limits and sign-off
- `docs/kenza-ai-documents.md` — AI client, notice summary, document pre-check
- `docs/fahim-proposal-tasks.md` — the five remaining proposal tasks and their evidence
- `docs/backup-restore.md` — database dump, restore drill and verification
- `docs/security-audit.md` — RLS, secrets, signed URLs, rate limits (NK-6)
- `docs/siam-activities-uploads.md` — leave evidence, activities and private uploads
- `docs/fahim-attendance-quiz.md` — rotating code, check-in window, quizzes
- `docs/document-integrity.md` — the honest limits of the document pre-check
- `docs/backup-restore.md` — database backup script and the restore test
- `docs/erd.md` — Mermaid ER diagram of the deployed tables (for Akib)
- `docs/test-plan.md` — QA test plan, scope, data, schedule (for Kenza)
- `docs/economic-feasibility.md` — ROI/payback worksheet for NK to fill
- `docs/report-chapters.md` — report chapters ready for Overleaf (for Siam)
- `docs/account-control.md` — registrar-issued accounts, ID sign-in, field locks

## Student area

`/student` is a full module area, not a single page. The navigation covers Today,
Attendance, Routine, Notices, Leave & documents, Quiz & exam, EMA, Results,
Course plan, Campus map and Alerts.

- Attendance uses the rotating class code plus one optional location reading.
  A reading outside the classroom geofence is flagged for the teacher instead of
  being silently accepted as verified.
- Routine drives the next-class countdown and the 30-minute in-app reminder.
- Results, course plan and building markers are never invented. They stay empty
  until real data is supplied, and say so on the page.
- The campus map is scoped to the student's own university. Live location is
  opt-in and stays on the device; no movement history is stored.
- `/student/profile` holds the student's contact details and identity documents
  (passport, visa, residence permit). Details read off a document live in the
  existing `documents` table with `leave_request_id` null, so a passport is
  never treated as leave evidence, and only the owner or an administrator can
  open it. Scans are uploaded by the student and served through a one-minute
  signed URL. A visa's entry deadline is never labelled an expiry.
- `/student/attendance` charts absences per class from the same
  `attendance_stats` view as the percentage, so an unmarked session counts as
  missed and an open session is not counted at all.
- `/student/activities` records competitions, workshops and departmental events.
  A record is pending until a teacher verifies it; only then does the verified
  badge appear on the dashboard. Evidence shares the private upload path and the
  document pre-check described below.
- `/student/notices` shows a teacher-reviewed summary of long notices under the
  original text. A read row is written when the notice is opened, which is what
  the faculty read-receipt screen counts.

`db/seed-kenza-documents.ts` records Kenza's Moroccan passport (NG8049275,
expires 24 Apr 2029), her Chinese X1 visa (L2863057) and her phone number, all
transcribed from the document photos she supplied. Her X1 visa has no stay
expiry: it required a residence permit within 30 days of entry, and that permit
is not on file yet, so the page says so instead of inventing a date.

`db/student-modules.sql` adds the routine, result, course-plan and building
tables plus the geofence columns. Run it once in the Supabase SQL Editor.

`db/seed-zzu-course-plan.ts` loads the real Software Engineering programme (36
courses across 8 semesters, 131 credits) into `course_plan` and puts the
SE-2024-01 students on that programme. Run it with `npx tsx
db/seed-zzu-course-plan.ts`; it upserts, so it is safe to repeat. Semesters 1–4
show as completed and semester 5 as in progress, because that is where the 2024
cohort is — no marks are written, so Results stays empty until grades exist.

Faculty at Zhengzhou University also pick their **school** on the sign-in
screen (`lib/zzu-schools.ts`, 38 schools — the source list names International
Education twice). The choice is kept in a cookie and shown on the faculty
overview; it grants no extra access.

## Faculty and administrator areas

`/faculty` answers three questions before anything else: what am I teaching, who
is waiting on me, and whose attendance is slipping. `/admin` is the same shape
for the whole university.

- Attendance sessions issue a six-digit code on the server every 30 seconds and
  keep only its SHA-256 hash. The whole check-in window closes after two
  minutes; reloading the console discards the code, and the teacher issues a
  new one.
  Opening a session notifies only enrolled students, without ever including
  the code in the alert: the code remains proof that it was shown in the room.
- The same website is installable as a PWA through `app/manifest.ts`. A native
  wrapper is possible later, but no native app is part of this release.
- A floating AcademiA+ support control opens sign-in, EMA and the real GitHub
  issue tracker. No contact address is invented; account access goes through
  the administrator who created the account.
- Optional attendance face check uses on-device face-api.js models to compare
  one capture with the profile photo. Photos and descriptors never leave the
  browser; only a match distance is recorded. It is not liveness detection and
  a mismatch is flagged for teacher review, never silently rejected.
- Password reset uses Supabase Auth's real email flow: `/forgot-password`
  requests a one-time 30-minute link and `/reset-password` exchanges its code
  before applying the same password policy. Sign-in can remember only the email
  address, never the password. SMTP and the production redirect URL must be
  configured in Supabase for real delivery.
- Team support (`/support`, `/admin/support`) gives signed-in users a private
  live chat with the admin team and a direct project email link. Run
  `db/final-support.sql` once for its table, RLS, immutable-message trigger and
  scoped notification helper. The same file enables the faculty Documents
  column and renewal verification.
- **Study progress** (`/faculty/progress`) lists every student on the teacher's
  rosters with attendance, approved leave, quiz attempts and a standing. Every
  figure is counted from stored rows — an open session never lowers it, and a
  quiz that was never set shows a dash, not a zero.
- **Notices** (`/faculty/notices`) has a composer with an editable AI-assisted
  summary. The summary is generated on request, not on page load; the teacher
  can rewrite every line, and the edited text is what students see. Each notice
  links to `/faculty/notices/[id]`, which lists exactly who has and has not read
  it, not only the count.
- **Activities** (`/faculty/activities`) is the verification queue. A teacher
  sees the student, the date, the description and a signed-URL link to the
  evidence, then verifies or leaves it pending. Verification stores the
  teacher's id and the time and alerts the student.
- **Leave** evidence is checked before the teacher reads it: SHA-256 duplicate
  detection, PDF producer/creator forensics, a perceptual hash for images, and a
  date-range check. The screen shows each reason and a risk score; it never
  approves or rejects on its own.
- **Messages** (`/student/messages`, `/faculty/messages`) is a private thread
  between one student and one teacher, one per class. The unread count appears
  in both shells. A message cannot be edited or deleted once sent, and the
  database refuses a thread between two people who do not share a class.
- Every action re-checks ownership on the server — the class, the session or
  the roster membership — on top of Row Level Security.

`db/messaging.sql` adds the messages table, its policies and the guard that keeps
a sent message unchangeable. Run it once in the Supabase SQL Editor. Until it is
run the Messages screens say so and the rest of the system is unaffected.

`db/fahim-attendance-quiz.sql` adds the two-minute check-in deadline, the
attendance index on flags, and the quiz integrity rules: questions are readable
by students only through a projection without the answer key, and `submit_quiz`
checks the timetable and roster, scores on the server and inserts exactly one
attempt. Run it once, after `db/schema.sql` and `db/student-modules.sql`. See
`docs/fahim-attendance-quiz.md` for the demo script.

`db/kenza-ai-documents.sql` adds the AI audit insert policy, the activity
verification and activity-evidence policies, the “all classes” leave policies,
`document_duplicate_count(sha256)` and the `rate_limit_events` /
`take_rate_limit` pair used by EMA, notice summaries, leave, activities and
check-in. It is idempotent and must run after the two files above.

### Migration order

```
db/schema.sql
db/student-modules.sql
db/fahim-attendance-quiz.sql
db/kenza-ai-documents.sql
db/account-control.sql
db/identity-access-correction.sql
db/admin-operations.sql
```

The app degrades honestly if any file has not run: the rate limiter allows
the action and marks itself degraded, a duplicate check falls back to the
student's own history, the activity/leave screens still work, and the
administration console shows setup notes instead of failing. Run them before
the demo so the audit trail and cross-student duplicate detection are real.

`db/admin-operations.sql` must run **last**, after
`db/identity-access-correction.sql`, because it extends the profile guard with
the account-security flags. It adds forced sign-out, forced password reset,
maintenance mode, tenant display settings, canned support replies, broadcast
history and the feedback/bug inbox. All new routes and actions are
administrator-only, checked in middleware, in `requireRole("admin")` on the
server and again in Row Level Security. Administrators still never see phone
numbers, identity documents, storage paths or leave reasons. Without the
migration, forced sign-out, forced password reset, maintenance mode, feedback,
canned replies, broadcasts and tenant settings stay inactive and their screens
say which SQL file to run; the offline logout, role boundaries and existing
console keep working.

### AI configuration

`lib/ai.ts` is the only provider client. It reads `AI_API_KEY`, `AI_BASE_URL`,
`AI_MODEL` and `AI_TIMEOUT_MS` on the server, times out after 5 seconds, retries
a 429 or 5xx once, and writes an `ai_requests` row for every call. With no key,
EMA answers from the verified record and the notice composer uses the extractive
fallback and labels the summary as rule-based rather than pretending a model
answered; every EMA call records its status in `ai_requests`. The API key is
never imported into a client component.
