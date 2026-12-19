# Administration operations console — 2026-12-19

All administrator features are implemented as admin-only routes and actions.
Every new page/action calls `requireRole("admin")` on the server, the middleware
guards `/admin`, RLS policies use `public.is_admin()`, and service role is used
only after the admin check (login lockout cleanup and Account 360 login-attempt
count). Administrators still cannot read student phone numbers, identity
documents, scans or leave reasons.

## What was added

| Area | Routes / files |
|---|---|
| People directory, Account 360, add admin with typed `ADD ADMIN` | `app/admin/people/`, `app/admin/people/[id]/`, `app/admin/people/new-admin/`, `app/admin/actions.ts` |
| Single + CSV bulk registration (up to 100 rows, no phone field) | `app/admin/register/`, `app/admin/register/bulk/`, `lib/csv.ts`, `lib/accounts.ts` |
| Class roster manager, class health, attendance/session monitor, at-risk list | `app/admin/classes/`, `app/admin/classes/[id]/`, `app/admin/academics/` |
| Read-only leave oversight without reason/evidence/attachments | `app/admin/leave/` |
| Safe CSV export centre (people, classes, rosters, attendance, leave, audit) | `app/api/admin/export/route.ts`, `app/admin/exports/` |
| Audit trail with server-side filters and CSV download | `app/admin/audit/` |
| Support inbox search/unread/canned replies, broadcast announcements, feedback triage inbox | `app/admin/support/`, `app/admin/announcements/`, `app/admin/feedback/`, `app/feedback/` |
| Login lockout manager, AI usage monitor, system health + maintenance mode, tenant display settings, global search, admin guide | `app/admin/security/`, `app/admin/ai/`, `app/admin/system/`, `app/admin/universities/[slug]/`, `app/admin/search/`, `app/admin/guide/` |
| Forced sign-out, forced password reset, maintenance mode, offline-compatible middleware | `lib/supabase/middleware.ts`, `app/signin/page.tsx`, `app/account/password/`, `app/maintenance/` |
| Disabled accounts: sign-in refused and existing sessions ended (`reason=disabled`) | `app/login/actions.ts`, `lib/supabase/middleware.ts`, `lib/auth.ts` |
| Migration (must run last) | `db/admin-operations.sql` |

## Local verification (production build)

Commands run in the scratch workspace with the real `.env.local`:

```bash
./node_modules/.bin/tsc --noEmit                 # clean
CI=1 ./node_modules/.bin/vitest run              # 11 files, 113 tests passed
node scripts/check-i18n.mjs                      # 622 keys, 450 phrases, 0 missing
next build                                       # success (Next.js 15.5.29)
BASE=http://localhost:3111 node 06-srs/check-admin-operations.mjs
```

### Browser check results

Stored as `admin-operations-2026-12-19.json`.

- **Admin session (`nk@zzu.edu.cn`)**: 30 admin/new routes opened with HTTP 200,
  expected content present, no crash, no phone/identity-document input and no
  sign-in screen. The script's heuristic flagged `/admin/register` and
  `/admin/people/new-admin` because they have legitimate email inputs; a
  focused recheck confirmed both render the admin shell, have no sign-in
  heading, and are registration forms.
- **Registration form**: 0 phone inputs, 0 file inputs, bulk link present.
- **Exports**: all six datasets return `text/csv` with the expected safe header,
  no forbidden columns (no phone, passport, visa, permit, document, attachment,
  reason, storage or path columns). Unknown dataset → 400, invalid audit record
  filter → 400, valid UUID record filter → 200, unauthenticated → 401.
- **Role isolation**: signed-in student (`kenza@zzu.edu.cn`) and faculty
  (`teacher2@zzu.edu.cn`) were sent back to `/student` or `/faculty` on all nine
  probed `/admin/*` routes with no admin content leaked; both got HTTP 403 from
  `/api/admin/export?dataset=people`.
- **Account 360**: force sign-out and force password reset controls visible; no
  passport/visa text and no tel input; the word "phone" appears only in the
  boundary notice saying it is never shown.
- **Browser page errors**: none.

`tests/csv.test.ts` covers CSV parsing (quoted commas, quotes, CRLF, BOM, blank
rows) and formula-injection protection in exported cells.

## After the migration is applied live

The new tables/columns exist only in `db/admin-operations.sql`, so this local
run exercised the pre-migration fallback path. Run that file **last** in the
Supabase SQL Editor, after `db/identity-access-correction.sql`. Then check live:

1. `/admin/system` — turn maintenance mode on/off; a student/faculty account
   should be parked on `/maintenance`, administrator stays in `/admin`.
2. Account 360 → Force sign out / Force password reset; the affected person must
   sign in again and choose a new password.
3. `/admin/register/bulk` — a small test batch; `/admin/exports` — one CSV.
4. `/feedback` as a student → visible in `/admin/feedback`; reply in
   `/admin/support` with a canned reply.
5. Keep the existing live checks: offline logout on Vercel and a live EMA call.
