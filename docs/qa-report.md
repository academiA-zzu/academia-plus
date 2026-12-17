# QA report — KE-7

**Owner:** Kenza · **Date:** 8 December 2026 · **Build:** `fahim/attendance` after
the `origin/main` merge

This report records what was executed, what failed, what was fixed, and what
still needs the live project. It is deliberately split: a green automated run is
not a green live run.

---

## 1. Automated results

| Check | Command | Result |
|---|---|---|
| Type check | `npm run typecheck` | **PASS** — 0 errors |
| Unit tests | `npm test` | **PASS** — 83 tests, 7 files (re-run 15 Dec 2026) |
| Production build | `npm run build` | **PASS** — every route compiles |
| Migration text assertions | `tests/migration.test.ts` | **PASS** — indexes, policies, security-definer functions |
| Upload rules | `tests/uploads.test.ts` | **PASS** — type, size, magic bytes, safe names |

Test files:

| File | Covers |
|---|---|
| `tests/attendance-core.test.ts` | percentage, 0/75/100, late, excused, window, risk |
| `tests/quiz-core.test.ts` | scoring, one attempt, status, China-time conversion |
| `tests/document-integrity.test.ts` | PDF metadata, duplicate, date range, Hamming distance |
| `tests/notice-summary.test.ts` | extraction, storage round-trip, model-output parsing |
| `tests/migration.test.ts` | attendance/quiz/AI migration invariants |

---

## 2. Defects found in this cycle

| # | Severity | Finding | Fix | Status |
|---|---|---|---|---|
| 1 | High | Leave form collected a file but the server action never uploaded or stored it | `submitLeave` now validates, hashes, uploads and records the document | Fixed |
| 2 | High | No SHA-256, duplicate check, MIME or size rule on leave evidence | `lib/uploads.ts` + `document_duplicate_count` + server-side validation | Fixed |
| 3 | High | `activities` had no student or faculty screen, although the table existed | Student add/withdraw, faculty queue and verification | Fixed |
| 4 | High | Notice read counts had no “who has not read” list | `/faculty/notices/[id]` read-receipt page | Fixed |
| 5 | High | `notices.ai_summary` was never written | Composer with generate → edit → publish | Fixed |
| 6 | Medium | EMA queried quiz status `published`, which is not in the enum | Changed to `open` | Fixed |
| 7 | Medium | Every `ai_requests` insert was refused by RLS, so the AI log was empty | `ai_insert` policy in the new migration | Fixed |
| 8 | Medium | “All classes” leave requests were invisible to every teacher | `leave_read_all_classes`, `leave_review_all_classes`, `documents_leave_all_classes` | Fixed |
| 9 | Medium | Teacher notifications were refused by the insert policy | `notifications_teacher_insert` | Fixed |
| 10 | Medium | Faculty could read an activity but not update it to verify | `activities_faculty_review` | Fixed |
| 11 | Medium | 10 MB uploads were rejected by the default 1 MB server-action limit | `next.config.ts` body limit 12 MB | Fixed |
| 12 | Low | Notice composer reset the form through a stale event target | Kept the form element in a local variable | Fixed |
| 13 | Low | Activity form did not refresh or clear after a successful save | `router.refresh()` and state reset | Fixed |
| 14 | High | Bootstrap admin check used PostgREST `or()` with a university name containing spaces, so the existing-admin check could fail and reopen setup | Two explicit queries, and the check now **fails closed** on any database error | Fixed |
| 15 | High | `/setup` could create an administrator on a public URL with no gate | `ADMIN_SETUP_KEY` is now required in production; keyless bootstrap only works on a developer machine | Fixed |
| 16 | Medium | A duplicate roll number created an Auth user before the profile insert failed | Uniqueness is checked first; `23505` is mapped to a readable message | Fixed |
| 17 | High | Client forms without `method` submitted as GET when JavaScript had not hydrated yet, putting the **password in the URL** | `method="post"` added to the setup, registrar, notice-composer and avatar forms; verified in the browser | Fixed |
| 18 | Medium | Running `npm run build` while the dev server was up left stale `.next` chunks, so hydration failed with 404s | Restart the dev server after a production build; not a code defect | Documented |

---

## 3. Open items

| Item | Why it is open | Owner / next step |
|---|---|---|
| Live Supabase run | No `.env.local` in this workspace; the migrations have not been applied to a project from here | NK or Fahim runs the four SQL files, then repeats the MANUAL rows in `docs/test-matrix.md` |
| Storage policies | They are dashboard settings, not SQL | Confirm the `documents` bucket is private and the README policies are applied |
| Signed-URL expiry | Needs a real file | Open a file, copy the URL, wait 60 s, reload |
| Email reset | Needs SMTP and the production redirect URL | NK configures Supabase Auth |
| Pull request | `gh` is not installed here | Open `https://github.com/academiA-zzu/academia-plus/pull/new/fahim/attendance` manually |
| AI key-on run | No key in this workspace | Kenza runs `docs/ai-evaluation.md` twice and records the score |
| Mobile pass | Needs a real phone or device emulation | Akib runs the 390 px checks |

None of these are code defects found by the automated suite. They are
environment steps that cannot be completed from a machine without the project
credentials.

---

## 4. Verification detail

### Build surface added in this cycle

```
/student/activities
/faculty/activities
/faculty/notices/[id]
```

Plus the existing routes recompiled unchanged: attendance, quizzes, leave,
notices, messages, progress, admin people/classes/audit.

### Database changes not yet applied

`db/kenza-ai-documents.sql` is idempotent and adds:

- four indexes (`documents.sha256`, `documents.leave_request_id`,
  `activities.verified_at`, `ai_requests.kind`);
- `ai_insert`, `activities_faculty_review`, `documents_activity_faculty`,
  `documents_leave_all_classes`, `leave_read_all_classes`,
  `leave_review_all_classes`, `notifications_teacher_insert`;
- `document_duplicate_count(text)` — count only, no file name or owner;
- `rate_limit_events` with RLS and no policy, and `take_rate_limit(text,
  integer, integer)` as a security-definer function.

### Honest limits repeated here

- A document pre-check flag is a reason to look, not a finding of fraud.
- A clean pre-check is not a certificate of authenticity.
- No OCR, no seal authentication, no signature verification, no liveness.
- EMA cannot perform an action, book a room or contact anyone.
- The AI provider may see notice text; it never receives an identity document.
- Attendance can be proxied by a determined student; the rotating code, the
  two-minute window, one row per student and the device/IP log raise the cost
  and leave evidence. They do not make proxy attendance impossible.

---

## 5. Live browser run — 13 December 2026

Executed by the agent in the OpenCode browser against `localhost:3000` connected
to the **live** Supabase project, signed in as `fahim@zzu.edu.cn`.

| Flow | Result | Evidence |
|---|---|---|
| Dashboard loads with real attendance (100.00 %, 4 of 4) | PASS | `evidence/01-dashboard.jpeg` |
| Notice opens and is marked Read | PASS | `evidence/04-notice-read.jpeg` |
| Activity submitted, shows Pending with a success message | PASS | `evidence/02-activity-pending.jpeg` |
| EMA “what is my attendance?” answers 100.00 % (4 of 4), matching the dashboard | PASS (fallback, no AI key) | `evidence/03-ema-attendance.jpeg` |
| Quiz page | No open quiz exists, so the empty state shows correctly; submission needs a teacher to open one | — |
| Leave evidence upload | **FAIL — `new row violates row-level security policy` on the storage object** | error captured in the network response |
| Identity scan upload (older feature) | **FAIL with the same storage error**, proving the cause is bucket configuration, not the new code | — |

### Defect found and fixed by this run

The `documents` bucket had **no object policies**, so every upload failed,
including the pre-existing identity scan. `db/kenza-ai-documents.sql` section 9
now creates the bucket if needed and adds owner/teacher/admin object policies,
and `lib/uploads.ts` stores files as `<auth.uid()>/<area>/<timestamp>-<name>` to
match them. `leave_student_delete` and the student **Withdraw** button were added
in the same change so a pending request can be cancelled.

**Release gate:** apply `db/kenza-ai-documents.sql` on the live project, then
repeat the leave upload. Until then, file upload is the only blocked flow found
in this run.

## 6. Sign-off

| Gate | Status |
|---|---|
| `npm run typecheck` | PASS |
| `npm test` | PASS (83, 7 files, 15 Dec) |
| `npm run build` | PASS |
| Migration files present and idempotent | PASS |
| Live role test (student → `/faculty`) | Pending live credentials |
| Live signed-URL expiry | Pending live credentials |
| AI key-on and key-off evaluation | **Done 15 Dec** — 20/20 with the key, 20/20 with it removed (`docs/test-evidence/ema-eval-2026-12-15.md`) |
| Second-person review | Pending PR review |
| Attendance code end to end (ST-04) | **Done 15 Dec on the local build** — `docs/test-evidence/st04-live-code-2026-12-15.md`; repeat on the deployed domain over mobile data |
| Row-level isolation, 22 checks | **Done 15 Dec** — 22 passed, 0 failed, 0 skipped (`docs/test-evidence/rls-fixture-2026-12-15.md`) |

The build is ready to hand to NK for integration. The live run is the release
gate, not the build.

---

## 7. Executed after this report — 15 December 2026

Everything below was run by the Project Manager on `main` at `74a908f`, against
the live Supabase project, from the local build. The deployed domain could not be
reached from this network (DNS block, section 5), so each item still owes one
repeat on mobile data.

| What | Result | Evidence |
|---|---|---|
| Unit tests | **83 passed, 7 files** (5 new tests for the absence-margin rule) | `npm test` |
| Row-level isolation, 22 checks | **22 passed, 0 failed, 0 skipped** | `docs/test-evidence/rls-fixture-2026-12-15.md` |
| ST-04 live attendance code | **PASS** — faculty opens a session, student's code accepted, roster shows present; session deleted, 50/100/75 % restored | `docs/test-evidence/st04-live-code-2026-12-15.md` |
| EMA 20-question set | **20/20 with the key, 20/20 without** | `docs/test-evidence/ema-eval-2026-12-15.md` |
| ID sign-in (`202480090129`, `ZZU-SE-001`) | **PASS** — roll and staff numbers resolve; wrong password refused | `docs/test-evidence/id-signin-and-clock-2026-12-15.md` |
| Header clock | **PASS** — no `--:--` in the server HTML or the header | same file |

### Defects found and fixed in this round

| # | Severity | Finding | Fix |
|---|---|---|---|
| 19 | High | A session seeded as `open` on 1 December still blocked the teacher's console — “a session is already open” with no way to start one, so the attendance code could not be demonstrated at all | `db/seed.sql` no longer seeds an open session; the existing row was set to `scheduled`, which moves no percentage |
| 20 | High | A staff number typed at sign-in was lower-cased before the lookup, so `ZZU-SE-001` never matched and every teacher saw “ID or password is incorrect” | `app/login/actions.ts` keeps the typed value for the ID lookup and matches case-insensitively, escaping LIKE wildcards |
| 21 | Medium | EMA's no-key fallback answered 7 of the 20 evaluation questions with “I could not verify that”, and answered “when are the exams” with the quiz rule | Fallback rules extended in `app/student/ema/actions.ts`; `absencesAllowed()` added to `lib/attendance-core.ts` with five tests |
| 22 | Low | The alerts header said “1 alerts” | Singular key added | 
| 23 | Low | The header clock printed `--:-- CST` for the first seconds of every page | `components/ChinaClock.tsx` starts from the render instant |

---

## 8. Executed after this report — 17–18 December 2026

Run on branch `fahim/attendance` against the live Supabase project and the
deployed app `https://academia-plus-pi.vercel.app`. Typecheck clean; unit tests
**106 passed, 10 files** (18 Dec).

| What | Result | Evidence |
|---|---|---|
| Student signs in with roll number and views profile | **PASS** — roll-number sign-in resolves to the student account; profile renders identity details read-only | live browser run, 18 Dec |
| Faculty saves phone and identity details for two students | **PASS** — phone saved for both students; passport and residence-permit details saved and shown on the student profile with expiry countdown | live browser run, 18 Dec |
| Student photo upload | **FAIL (UI error) then fixed** — the private upload and profile update succeeded and the new photo showed, but the client threw after the await | defect 24 below |
| EMA fallback | **PASS** — attendance question answered from the verified record with no AI key (`node scripts/check-ai.mjs` reports `AI_API_KEY is not set`) | live browser run + script, 18 Dec |
| Row-level isolation, 22 checks | **22 passed, 0 failed, 0 skipped** with no service key; fixture class `SE-2024-02` present | `docs/rls-report.md` (18 Dec) |

### Defects found and fixed in this round

| # | Severity | Finding | Fix |
|---|---|---|---|
| 24 | Medium | Student photo upload saved the photo but showed “Cannot read properties of null (reading `reset`)” because the async submit handler used `event.currentTarget` after `await`; the admin register form had the same pattern | `app/student/profile/AvatarUpload.tsx` and `app/admin/register/RegisterForm.tsx` capture `event.currentTarget` into a local `form` before any `await` |
| 25 | Medium | The RLS harness needed the service key for the second-class fixture, and the “faculty cannot read a document of a student they do not teach” check could pass on an empty table | `db/rls-harness.mjs` aims the cross-class checks with the fixture teacher's own session and requires the fixture teacher to read its class's document first or the check is skipped; `db/rls-fixture.mjs --evidence-only` creates the fixture leave-evidence row with the student's session; `tests/migration.test.ts` pins the correction migration's rules; `docs/rls-report.md` regenerated with 22/22 |
| 26 | Medium | `scripts/check-account-control.mjs` still expected a student-editable phone and hardcoded a roll number, and `README.md` / `docs/account-control.md` still described the pre-correction access model | Script now expects the phone update to be refused, reads the student's real `student_no`, and requires the service key so it can restore the profile after attempted updates; docs and the setup script list the sixth migration last; tests pin the wording and order |

### Resolved on 18 December after the merge

- `fahim/attendance` was merged into `main` at `b6d7ba4` (fast-forward from
  `71b35c6`) on NK's instruction after a self-review: typecheck clean, 106 tests
  passing, build passing, 22/22 RLS checks re-run live, no real document numbers
  or keys in the diff.
- Deployed-site check after the merge: `/student/profile` photo upload showed
  **Photo updated.** with no client error (defect 24 verified fixed live).
- `db/identity-access-correction.sql` is live: a direct signed-in class-faculty
  SELECT of the student's identity documents returned the passport and
  residence-permit rows (the old `documents_read` policy returned none).

### Release gates still open

- Run `node scripts/check-account-control.mjs` with the service key once it is
  in `.env.local`; the policy itself is applied live.
- Live DeepSeek key: credit is still absent and the key is not in Vercel yet;
  the fallback remains verified.
- Kenza's residence permit and Akib's passport details are still with NK.
- Database backup dump waits for `SUPABASE_DB_URL`; `pg_dump`/`pg_restore`/`psql`
  17.12 are installed and on PATH.

