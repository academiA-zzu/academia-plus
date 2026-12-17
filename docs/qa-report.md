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
| Unit tests | `npm test` | **PASS** — 101 tests, 10 files (re-run 17 Dec 2026) |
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
| `tests/i18n.test.ts` | every phrase passed to `t()` has a translation in all five locales |
| `tests/identity-mask.test.ts` | identity number masked to at most the last four characters |
| `tests/identity-labels.test.ts` | identity card labels named after their document and translated |
| `tests/locale-codes.test.ts` | browser `Accept-Language` parsing, weights, fallback and shared cookie name |
| `tests/uploads.test.ts` | upload type, size, magic bytes and safe file names |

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
| `npm test` | PASS (101, 10 files, 17 Dec) |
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

## 8. Re-run after the locale and identity changes — 17 December 2026

On `main` at `0c74c8e` on 17 December 2026:

- `npm test`: **101 tests passed in 10 files** (vitest 5.1.2, Node v26.15.0,
  npm 11.21.3). Two files were added since 16 December:
  `tests/locale-codes.test.ts` (11 cases) and `tests/identity-labels.test.ts`
  (3 cases).
- `npm run typecheck`: no errors.
- `npm run build`: passes.

Output and per-file counts are in `docs/test-evidence/test-count-2026-12-15.md`
under "17 December — 101 tests in 10 files". The dated sections above keep the
count that was measured on their own day.
