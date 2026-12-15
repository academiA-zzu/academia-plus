# Security hardening — NK-6 evidence

**Owner:** NK · **Support:** Kenza (rate limits, document policies) · **Date:** 8 December 2026
**Proof run:** 14 December 2026, on `main` (first section below)

This is the audit trail for NK-6. It lists what was checked, how it was checked,
and what is still a manual step in the Supabase dashboard.

---

## 0. Proof run — 14 December 2026

Everything in this section was executed against the live project
(`nnlkzsbygmdiovgmfmxx`) with three real accounts and the publishable key only.
No service-role key was used: these are checks a client can repeat.

| Check | Command | Result |
|---|---|---|
| Isolation attacks (22 scenarios) | `node db/rls-harness.mjs --out docs/rls-report.md` | **22 passed, 0 failed, 0 skipped** on 15 Dec after `node db/rls-fixture.mjs` planted the second class (14 Dec: 17 passed, 5 skipped) |
| Coverage: every table, every role | `node scripts/rls-table-sweep.mjs --out docs/rls-sweep.md` | **22 passed, 0 failed**, 3 shared tables currently empty, 25 tables |
| Signed URL expiry | `node scripts/check-signed-url.mjs` | **PASS** — public URL 400; signed URL 200 with 71 085 bytes; after 68 s 400 `InvalidJWT … exp claim`; test object removed |
| Rate limit | `take_rate_limit('nk6-proof-…', 2, 60)` three times as the student | allowed (`remaining 1`) → allowed (`remaining 0`) → **blocked, `retry_after_seconds 60`** |
| `rate_limit_events` readable? | REST as anonymous, as student | `200 []` — RLS returns no rows to anyone; only the function writes |
| Secret scan | `git grep` working tree + `git log -p --all` for `sk-…`, `sb_secret_…`, JWTs | **no match**; `.env.local` is ignored by `.gitignore:14` |
| Student types a staff URL | headless Chrome as the student, then `/faculty` and `/admin` | both land on `/student`; screenshot `docs/test-evidence/student-faculty-denied-2026-12-14.png` |
| Audit trail readable, not writable | `/admin/audit` as the admin, plus a REST read | 15 entries from 5 tables, no edit or delete control; screenshot `docs/test-evidence/audit-log-2026-12-14.png` |

What the five skipped harness checks needed (not a bug, a missing fixture): a
second class that the demo student is **not** enrolled in, and a student who is
on **no** roster of the demo teacher. Both now exist. `db/rls-fixture.mjs`
creates `SE-2024-02` with its own teacher (`teacher2@zzu.edu.cn`), one student
who is in that class only (`student3@zzu.edu.cn`), a notice, a session, a quiz
and one placeholder document. The harness was re-run on 15 December 2026:
**22 passed, 0 failed, 0 skipped**. `node db/rls-fixture.mjs --remove` deletes
the fixture again; the team's class, roster and percentages are never touched.

With this run the only open item in NK-6 is the independent repeat by a second
person (Kenza, KE-7). The two demo fixtures that turned the five skips into
passes are now checked in (`db/rls-fixture.mjs`), so a re-run reproduces the
22/22 line without any manual setup.

---

## 1. Row Level Security

`db/schema.sql` enables RLS on every table and defines the base policies.
`db/kenza-ai-documents.sql` adds the missing insert/update policies found during
this audit.

| Table | Student | Faculty | Admin |
|---|---|---|---|
| `profiles` | own row; role cannot change | students in own classes | all |
| `classes` | classes they belong to | own classes | all |
| `class_members` | own enrolments | own class rosters | all |
| `sessions` | own classes | own classes | all |
| `attendance` | own rows | sessions in own classes | all |
| `attendance_flags` | none | own sessions | all |
| `notices` | own classes | own classes | all |
| `notice_reads` | own receipts | receipts for own notices | all |
| `notifications` | own rows | may insert to own students (new policy) | all |
| `leave_requests` | own rows, pending only on insert | own classes and “all classes” students (new policy) | all |
| `activities` | own rows; pending only | verify own students (new policy) | all |
| `documents` | own rows | leave evidence and activity evidence for own students | all |
| `quizzes` | non-draft for own classes | own classes | all |
| `quiz_questions` | open quiz for own class; `correct_index` hidden by `quiz_questions_public` | own quizzes | all |
| `quiz_attempts` | own attempt only | attempts in own quizzes | all |
| `ai_requests` | own usage | own usage | all |
| `audit_log` | none | none | read; everyone signed in may append |
| `rate_limit_events` | none | none | none (function only) |

### Policies added by `db/kenza-ai-documents.sql`

- `ai_insert` — a signed-in user may write their own AI log row. Before this,
  every `ai_requests` insert was refused and the AI audit trail was empty.
- `activities_faculty_review` — a teacher may update an activity belonging to a
  student in one of their classes.
- `documents_activity_faculty` — a teacher may read a document whose
  `ai_extract->>'activity_id'` points to their student's activity.
- `leave_read_all_classes` / `leave_review_all_classes` — requests addressed to
  “all classes” (`class_id is null`) are visible to a teacher of that student.
- `notifications_teacher_insert` — a teacher may alert their own student about a
  leave decision or a verified activity.

### Proof to run in the Supabase SQL editor

Sign in as a student in the app, then run these with the student's JWT through
the REST client or the app. The expected result is zero rows or an RLS error:

```sql
-- another student's attendance
select * from attendance where student_id <> auth.uid();

-- another student's leave request
select * from leave_requests where student_id <> auth.uid();

-- any document not owned by the student and not shared through a leave request
select * from documents where owner_id <> auth.uid();
```

The URL test is the one the teacher will try: log in as a student and type
`/admin` and `/faculty/attendance`. `requireRole` redirects to the student
dashboard before any query runs.

---

## 2. Secrets

- `.env.local` is not committed; `.env.example` contains names only.
- `AI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY` and any model key are read only in
  server modules (`lib/ai.ts`, `lib/supabase/server.ts`, server actions).
- The repository is public, so the seed data uses placeholder student numbers
  `202480090001`–`202480090003` and the demo account has a published password.
- Search performed before the final commit:

```powershell
git grep -n -I -E "sk-[A-Za-z0-9]{20,}|service_role|SUPABASE_SERVICE_ROLE_KEY=.*[A-Za-z0-9]"
```

Only `.env.example` names and documentation references should appear.

---

## 3. Signed URLs

- The `documents` bucket is private.
- Files are opened only through:
  - `/student/documents/[id]` — owner-only query, then `createSignedUrl(path, 60)`;
  - `/faculty/documents/[id]` — RLS-limited query, then `createSignedUrl(path, 60)`.
- No page renders `file_path` or a public storage URL.
- A copied URL stops working after 60 seconds.

A manual check is still worth doing in Supabase → Storage → `documents`: the bucket
must be **Private**. The object policies themselves are now in
`db/kenza-ai-documents.sql` section 9 (owner folder, teacher evidence read,
admin all), so applying that migration is enough — no policy needs to be clicked
together by hand. If uploads fail with an RLS error, do not make the bucket
public; apply the migration. The 14 December run proves the result from the
outside: an unsigned public URL returns 400, while a signed URL works for 60
seconds and then fails with `InvalidJWT`.

---

## 4. Rate limits

`db/kenza-ai-documents.sql` creates `rate_limit_events` and
`take_rate_limit(key, limit, window_seconds)`, a `security definer` function
that counts and inserts in one call. The table has RLS enabled and no policy, so
clients cannot read or write it directly.

Limits in code:

| Endpoint | Limit |
|---|---|
| EMA | 60 questions per user per hour |
| Notice summary | 20 per user per hour |
| Leave submission | 8 per user per hour |
| Activity submission | 12 per user per hour |
| Attendance check-in | 20 per user per 10 minutes |

The limiter fails open when the migration is missing, and fails closed with a
readable message when the limit is reached.

---

## 5. Audit log

- `audit_log` is append-only: insert policy for signed-in users, select policy
  for admins, and no update/delete policy at all.
- Role changes, class changes, session open/close, manual marks, notices,
  leave decisions, quiz changes and activity verification write a row.
- The admin viewer (`/admin/audit`) shows actor, action, entity and time.

---

## 6. Remaining risks (honest list)

| Risk | Status | Mitigation |
|---|---|---|
| Proxy attendance | Not solvable in software | rotating code, 2-minute window, one row, device/IP log, teacher live list |
| Public demo password | Accepted for the course demo | rotate after submission; never use for real student data |
| Storage policies | Manual dashboard setting | Covered by `db/kenza-ai-documents.sql` §9 |
| Admin can bypass `main` protection | Platform limitation | reserved for emergencies; every feature goes through a PR |
| AI provider sees notice text | Policy question | no student identity documents are sent; EMA sends only the student's own verified facts |
| PDF text extraction | Not implemented | the report says `name_not_verified` and the teacher checks manually |

---

## 7. Sign-off checklist

- [x] RLS enabled on all 25 tables; 22 isolation scenarios and a full-table sweep run on 14 Dec.
- [x] Student cannot reach `/faculty` or `/admin` (server redirect).
- [x] Faculty queries are limited to own classes by policy, not only by the UI.
- [x] `documents` bucket private and served through 60-second signed URLs — proven live on 14 Dec.
- [x] No service-role key in the repository (working tree and full history scanned 14 Dec).
- [x] AI and check-in endpoints rate limited — limiter exercised live on 14 Dec.
- [x] Audit log append-only.
- [x] Storage policies verified in the live Supabase project: upload into the owner's folder
      succeeded, unsigned public URL refused, signed URL expired on time.
- [ ] Live URL permission test repeated by a second person (Kenza, KE-7).
