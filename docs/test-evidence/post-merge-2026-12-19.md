# Post-merge website check — 19 Dec 2026

Merged `origin/main` (`3b38a70`, including the `fahim/attendance` branch) and
tested a production build of the same code locally (`next build` + `next start`,
`http://localhost:3111`). The deployed Vercel build for `3b38a70` reports both
project checks **success**.

## Automated checks

- `tsc --noEmit`: clean.
- `vitest run`: **106 passed**, 10 files.
- `node scripts/check-i18n.mjs`: 604 dictionary keys, 449 phrases used,
  **0 missing**.
- `next build`: compiled successfully; `/faculty/students/[id]`,
  `/faculty/students/[id]/scan`, `/student/profile` and `/admin/register` built.

## Product fixes confirmed

| Bug | Check | Result |
|---|---|---|
| Photo upload saved the photo but showed `Cannot read properties of null (reading 'reset')` after the `await` | `06-srs/check-avatar-upload.mjs` (Kenza, 390 px) | **Pass** — “Photo updated.”, photo saved, original photo restored, 0 page errors |
| Admin register form had the same post-`await` form reset pattern | Code review of `app/admin/register/RegisterForm.tsx` and grep for `currentTarget` | Captured before `await`; no other async handler reads it after an await |
| Admin could reach the faculty identity editor | `06-srs/check-identity-access.mjs` | **Pass** — redirected to `/admin`, no passport form, no passport number |
| Student could edit identity or phone | `06-srs/check-identity-access.mjs` | **Pass** — only `avatar-file` input, view-only notice present, passport shown read-only |
| Faculty can update and verify | `06-srs/check-identity-access.mjs` | **Pass** — phone saved, passport saved, Verified badge shows, no overflow at 1280 px |
| Another teacher could open Kenza's identity page | `06-srs/sweep-routes.mjs` (`teacher2@zzu.edu.cn`, class `SE-2024-02`) | **Pass** — Kenza not on their progress page, no passport form or number on `/faculty/students/<id>` |
| Student could open the faculty identity page | `06-srs/sweep-routes.mjs` | **Pass** — redirected to `/student`, no faculty editor |
| Broken pages / client errors / overflow | `06-srs/sweep-routes.mjs` — 16 student, 12 faculty, 9 admin routes | **37 routes, all 200**, no page errors, no console errors, no error boundary, no horizontal overflow at 1280 px |

## Still owned by NK in the dashboards

- Apply `db/identity-access-correction.sql` in Supabase → SQL Editor (service
  role key cannot run DDL; the dashboard login is not on this machine), then
  run `node scripts/check-account-control.mjs` to confirm the policy change.
- Decide when to add the DeepSeek key to Vercel, then run
  `node scripts/check-ai.mjs` and save its output.
