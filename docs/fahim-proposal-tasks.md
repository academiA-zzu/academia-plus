# Fahim's five remaining tasks from the revised proposal

Source: `AcademiA-Proposal-Fahim.pdf`, section 7 (NK, 7 December 2026).
This note tracks each task against something that can be shown, because the
proposal accepts a task only when its deliverable exists.

Updated 18 December 2026 with the live run on the deployed app and the live
Supabase project.

| # | Task in the proposal | Status | Evidence / what is left |
|---|---|---|---|
| 1 | Enter Fahim's and Akibul's identity data (phone, passport, visa) | **Partly done — phone and student ID done live for both; Fahim's passport done live** | Akib's student ID and phone and Fahim's phone were entered on the live app on 18 Dec through the faculty student editor. Fahim's passport details were entered the same way and now show on `/student/profile` with an expiry countdown. `db/identity-data.local.json` holds the same values plus the passport details for the seeder. **Left:** Akib's passport details are still with NK; do not wait for them, add them when NK sends them. Fahim's phone was recorded earlier as one number and NK's latest message gives another; the latest confirmed value is in use — ask NK to confirm which is correct before the demo. |
| 2 | Add residence-permit records so the stay expiry can be tracked | **Partly done — Fahim's permit is live; Kenza's is waiting on her document details** | Fahim's residence permit is on the live profile as a `residence_permit` row, with issue date, expiry, authority and category; `/student/profile` shows the permit countdown and `/student` says “Residence permit on file”. The permit is the stay authorisation, so no separate X1 visa row is created while it is valid. **Left:** Kenza's permit must be added first once her permit number, issue date, expiry date and issuing authority are available. Do not invent them; ask NK. After that, add Akib's permit when his details arrive. |
| 3 | Restore the EMA live model and verify the 5-second target | **Code and fallback verified; live key not added yet** | `scripts/check-ai.mjs` ran locally on 18 Dec and reported `AI_API_KEY is not set`; the live app was checked in the browser on 18 Dec and EMA answered the attendance question from the verified record using the rule-based fallback. `lib/ai.ts` still has the 5 000 ms budget, one retry on 429/5xx and an `ai_requests` row per call. **Left:** DeepSeek credit is still absent, and NK said not to add the live key to Vercel until told. Once credit exists, add `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` to Vercel, deploy, then run `node scripts/check-ai.mjs` and record its output under `docs/test-evidence/`. |
| 4 | Re-run the RLS harness and keep the output as evidence | **Done** | Re-ran live on 18 Dec against `nnlkzsbygmdiovgmfmxx.supabase.co` with **no service key**: **22 passed, 0 failed, 0 skipped**. Output saved in `docs/rls-report.md`. The harness now uses the second-class fixture teacher (`teacher2@zzu.edu.cn`, class `SE-2024-02`) to aim the cross-class checks, and the fixture has a leave-evidence document so the “faculty cannot read a document of a student they do not teach” check is non-vacuous. `node db/rls-fixture.mjs --evidence-only` recreates the evidence row using only the anon key. |
| 5 | Export a database backup and write restore steps | **Procedure written, wrapper script ready, PostgreSQL client tools installed; dump not run yet** | `docs/backup-restore.md` has the dump command, the storage/Auth caveats, the restore drill and the verification queries. `db/backup-database.ps1` reads `SUPABASE_DB_URL` from `.env.local` and writes a custom-format dump to gitignored `backups/`. PostgreSQL 17.12 client tools (`pg_dump`, `pg_restore`, `psql`) were installed on 18 Dec under `C:\Users\ASUS\AppData\Local\Programs\pgsql-17\pgsql\bin` and added to the user PATH. **Left:** `.env.local` has no `SUPABASE_DB_URL`; the script stopped with `Add SUPABASE_DB_URL=... to .env.local`, so no dump exists yet. Add the direct connection URI, run `powershell -NoProfile -ExecutionPolicy Bypass -File .\db\backup-database.ps1`, store the dump privately, and record the date and filename in `docs/qa-report.md`. |

Nothing in this list needs new product code beyond what is already pushed. It is
data entry, provider configuration and evidence collection — exactly the work the
proposal allocates to the back-end and AI developer.

## Commands

```powershell
# Everything below, in the right order, once .env.local and the identity JSON
# are filled in:
# PowerShell may block .ps1 files on a fresh Windows profile; bypassing the
# policy for this one run works without changing machine settings:
powershell -NoProfile -ExecutionPolicy Bypass -File .\scripts\finish-setup.ps1
```

Or run each step separately:

```powershell
# 1 + 2 — identity records (no real document details in the repository)
Copy-Item db/identity-data.example.json db/identity-data.local.json
# edit the local file with the real passport, visa and permit details
npx tsx db/seed-student-documents.ts

# 3 — live model check, after the Vercel variables are set
node scripts/check-ai.mjs

# 4 — RLS evidence (service key optional when the fixture exists)
node db/rls-fixture.mjs --evidence-only
node db/rls-harness.mjs --out docs/rls-report.md

# 5 — backup, then follow docs/backup-restore.md
powershell -NoProfile -ExecutionPolicy Bypass -File .\db\backup-database.ps1
```

## Release gates noticed on 18 December

- `db/identity-access-correction.sql` is applied live: after the merge, a direct
  signed-in class-faculty SELECT of the student's identity documents returned
  the passport and residence-permit rows on 18 Dec, which is the corrected
  `documents_read` policy. The student phone lock is enforced by the same file's
  `guard_profile_fields`; the full `scripts/check-account-control.mjs` run still
  needs `SUPABASE_SERVICE_ROLE_KEY` locally because the script attempts updates
  and restores the demo profile afterwards.
- The photo-upload client fix reached the deployed domain after the merge. On
  18 Dec the live `/student/profile` upload showed **Photo updated.** with no
  client error.
- `fahim/attendance` was merged into `main` at `b6d7ba4` (Vercel auto-deployed)
  on NK's instruction.
- Akib's passport and Kenza's residence-permit values are not in the repository
  and are not on the live profile yet. Ask NK for them; do not invent them.
- The backup dump and the live DeepSeek key still wait for `SUPABASE_DB_URL` and
  `AI_API_KEY` in `.env.local`; PostgreSQL client tools (17.12) are installed.

`db/identity-data.local.json` and `backups/` are gitignored. The repository is
public, so real passport numbers, visa numbers and student phone numbers must
never be committed — the same rule NK applied to the seed data.
