# Fahim's five remaining tasks from the revised proposal

Source: `AcademiA-Proposal-Fahim.pdf`, section 7 (NK, 7 December 2026).
This note tracks each task against something that can be shown, because the
proposal accepts a task only when its deliverable exists.

| # | Task in the proposal | What exists now | What is still needed |
|---|---|---|---|
| 1 | Enter Fahim's and Akibul's identity data (phone, passport, visa) | `db/seed-student-documents.ts` writes the same `documents` structure Kenza uses; `db/identity-data.example.json` is the template | The real document details. Copy the example to `db/identity-data.local.json`, fill it from the originals, run the seeder |
| 2 | Add residence-permit records so the stay expiry can be tracked | `residence_permit` is already a supported document type with an `expires_on` countdown on `/student/profile` and `/student` | The permit number, issue date and expiry date from the two students, added through the same JSON file |
| 3 | Restore the EMA live model and verify the 5-second target | `lib/ai.ts` defaults to a 5 000 ms timeout, retries once, logs every call and falls back honestly; `scripts/check-ai.mjs` measures the live answer | DeepSeek credit plus `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` in Vercel. Run the check script and keep its output |
| 4 | Re-run the RLS harness and keep the output as evidence | `db/rls-harness.mjs` — 18 checks across two students, a teacher and a guest, including the new activities, AI log and rate-limit rules | Run it against the live project after `db/kenza-ai-documents.sql`, save the printed table |
| 5 | Export a database backup and write restore steps | `docs/backup-restore.md` has the dump command, the storage caveat and the restore drill | Run the dump once, store the file somewhere private, and record the date |

Nothing in this list needs new product code beyond what is already pushed. It is
data entry, provider configuration and evidence collection — exactly the work the
proposal allocates to the back-end and AI developer.

## Commands

```powershell
# Everything below, in the right order, once .env.local and the identity JSON
# are filled in:
.\scripts\finish-setup.ps1
```

Or run each step separately:

```powershell
# 1 + 2 — identity records (no real document details in the repository)
Copy-Item db/identity-data.example.json db/identity-data.local.json
# edit the local file with the real passport, visa and permit details
npx tsx db/seed-student-documents.ts

# 3 — live model check, after the Vercel variables are set
node scripts/check-ai.mjs

# 4 — RLS evidence
node db/rls-harness.mjs

# 5 — backup, then follow docs/backup-restore.md
```

`db/identity-data.local.json` and `backups/` are gitignored. The repository is
public, so real passport numbers, visa numbers and student phone numbers must
never be committed — the same rule NK applied to the seed data.
