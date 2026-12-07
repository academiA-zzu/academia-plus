# Attendance engine and quizzes (Fahim)

This note covers FA-1 to FA-6 in `WORK_ASSIGNMENT.md`: the attendance data
layer, the rotating check-in code, the 75 % alert, the teacher console, the quiz
module, and the tests that keep them honest.

Everything here is server-first. The browser shows a code, sends a code and
sends answers; the decision is always made in a server action or in Postgres,
and the database keeps a record of who did what.

## What changed

| Task | Where | What it does |
| ---- | ----- | ------------ |
| FA-1 | `lib/attendance-core.ts`, `lib/attendance.ts`, `lib/staff.ts` | Percentage, 75 % boundary, recovery count, session timing, class roster and at-risk queries. The arithmetic exists once. |
| FA-2 | `app/faculty/actions.ts`, `app/faculty/attendance/SessionConsole.tsx`, `app/student/attendance/actions.ts` | The server generates a six-digit code, stores only its SHA-256, rotates it every 30 seconds, and refuses any check-in after two minutes. |
| FA-3 | `app/student/attendance/actions.ts`, `app/faculty/attendance/*` | A stable device id is hashed and the request IP is stored on each check-in. The existing trigger raises `same_device`; an outside-geofence flag is added. Flags appear on the teacher's screen. |
| FA-4 | `app/faculty/quizzes/*`, `app/student/quiz/*`, `lib/quiz-core.ts` | A teacher builds a quiz, publishes and closes it on a timetable, and reads every attempt. A student answers once; the score is computed server-side. |
| FA-5 | `app/faculty/attendance/[id]/page.tsx`, `app/faculty/actions.ts` | A closed session has a review page: the roster, the proof that was captured, and a correct button per student. Every correction is written to `audit_log`. |
| FA-6 | `tests/*`, `db/fahim-attendance-quiz.sql` | Unit tests for the percentage edge cases, the check-in window, quiz scoring and time zones, plus assertions that the indexes the queries need still exist. |

## Apply the database migration

Run once in the Supabase SQL Editor, **after** `db/schema.sql` and
`db/student-modules.sql`:

```
db/fahim-attendance-quiz.sql
```

It is idempotent; running it twice is safe. It adds:

1. `sessions.checkin_closes_at` and `idx_sessions_open`.
2. `idx_flags_session` and a policy that lets a student record their own
   outside-geofence flag.
3. Quiz indexes for the class/status list, question order and attempts.
4. `trg_quiz_attempt_guard`: a submitted attempt cannot be changed or deleted,
   and an attempt can only be inserted while the quiz is open and the student is
   on the roster.
5. `public.quiz_questions_public`, a projection without `correct_index`, and
   `submit_quiz(quiz, answers)`, which validates the timetable and roster,
   requires every question to be answered, computes the score from the stored
   key and inserts exactly one attempt.

The application still runs before the migration, with honest fallbacks: without
`checkin_closes_at` the two-minute window is computed from `starts_at`, and
without `submit_quiz` the same validation and scoring runs in the server action.
See `db/fahim-attendance-quiz.sql` for verification queries.

## Demo script

Use the seeded accounts in `db/seed.sql`; the demo class and the 50 %, 100 % and
75 % students are already there.

### 1. Rotating code, old code rejected (FA-2)

1. Sign in as the teacher, open **Attendance**, choose a class and start a
   session with **Share my location** on.
2. A six-digit code appears. Wait for the countdown to reach zero; the code
   changes.
3. As a student, enter the **previous** code. The server answers "That code is
   not active for your classes" because only the current hash is stored.

### 2. Duplicate check-in rejected (FA-2)

1. With the current code, check in once as the student.
2. Enter the same code again. The unique `(session_id, student_id)` index
   returns "Attendance is already recorded for this session."

### 3. After two minutes (FA-2)

1. Leave a session open for more than two minutes.
2. The console shows **Check-in window closed** and stops rotating.
3. Enter the last visible code as a student. The server refuses it and asks the
   teacher to mark manually.

### 4. 75 % alert and device flag (FA-3)

1. Sign in as Kenza (50 %). The student attendance page shows a red
   **Below 75%** alert and the sessions needed to recover.
2. In the same browser, check in two different students for the same session.
   The trigger writes a `same_device` flag; the console shows it under the
   roster and on the student's row.

### 5. Teacher correction (FA-5)

1. Close a session with three students marked.
2. Open **Review** on that session. Exactly those three are present.
3. Correct one student. The change appears immediately, and
   `audit_log` has an `update` row naming the teacher and the new status.

### 6. Quiz, correct score, one attempt (FA-4)

1. As the teacher, open **Quizzes**, build a three-question quiz, and publish.
2. As the student, answer it. The score is the sum of the marks of the correct
   answers.
3. Submit again. The second submission is refused by the unique attempt and the
   guard trigger; the stored score cannot be changed afterwards.

## Automated checks

```bash
npm run typecheck     # TypeScript, no emit
npm test              # 43 unit tests
npm run build         # production build, every route
```

The tests cover:

- 0 %, 100 %, 66.67 %, the exactly-75 % boundary and the 75 % seed case;
- a late arrival counting as attended, an excused absence not counting;
- sessions needed to recover, including 0 of 4 and 2 of 4;
- the two-minute window at 119 s and 120 s, the explicit deadline column and a
  legacy row without it;
- old-code rejection and a code with no expiry;
- quiz scoring with partial answers, numeric-string marks and a missing key;
- quiz opening and closing instants, and Zhengzhou time conversion;
- the presence of every index the attendance and quiz queries depend on.

## Notes and limits

- The check-in window is enforced on the server. The console stopping its
  rotation is a convenience, not the security boundary.
- A device id lives in `localStorage`; private mode may block it. No device hash
  is then stored, which is honest, and the location check still runs.
- Geolocation requires HTTPS or `localhost`. A denied permission is recorded as
  `denied` and is not treated as verified.
- `quiz_questions_public` is a view, not a table: students can read questions
  only while the quiz is open and they are on the roster, and never see
  `correct_index`.
- The live page was built and type-checked locally; the database migration needs
  Supabase credentials and must be run by the project owner.
