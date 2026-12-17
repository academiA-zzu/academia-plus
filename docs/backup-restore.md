# Database backup and restore

**Owner:** Fahim · **Proposal task 5**

The demo must not depend on a database that can be lost. This note is the backup
procedure and the restore drill, with the commands that actually work against a
Supabase project.

---

## 1. What a Postgres dump does and does not cover

| Covered | Not covered |
|---|---|
| Every table, policy, function, trigger and view | Files in the `documents` storage bucket |
| Seed attendance, notices, quizzes and attempts | Supabase Auth users and their passwords |
| `ai_requests` and `audit_log` evidence | Vercel environment variables |

Storage files must be copied separately, and Auth accounts are recreated from
the dashboard or the seed scripts. Do not claim the dump alone restores the whole
system.

---

## 2. Take a backup

Supabase → **Project Settings → Database → Connection string → URI**. Use the
**direct connection** (port 5432), not the pooler, for a dump.

```powershell
$env:Path = [System.Environment]::GetEnvironmentVariable("Path","Machine") + ";" + [System.Environment]::GetEnvironmentVariable("Path","User")
New-Item -ItemType Directory -Force backups | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmm"
pg_dump "postgresql://postgres:<DB_PASSWORD>@db.<PROJECT_REF>.supabase.co:5432/postgres" `
  --schema=public --no-owner --no-privileges `
  --file="backups/academia-$stamp.sql"
```

Replace `<DB_PASSWORD>` and `<PROJECT_REF>` locally. Never paste the filled
command into the group chat or a commit.

Verify the file is real before trusting it:

```powershell
Get-Item backups\academia-*.sql | Sort-Object LastWriteTime -Descending | Select-Object -First 1
Select-String -Path backups\academia-*.sql -Pattern "create table if not exists public.attendance" | Select-Object -First 1
```

`backups/` is gitignored. Upload the file to private storage (a drive folder the
team controls), not to the repository.

### The wrapper script

`db/backup-database.ps1` reads `SUPABASE_DB_URL` from `.env.local` and writes a
custom-format dump to `backups\academia-<stamp>.dump`:

```powershell
# .env.local: SUPABASE_DB_URL=postgresql://postgres:<password>@db.<project-ref>.supabase.co:5432/postgres
powershell -NoProfile -ExecutionPolicy Bypass -File .\db\backup-database.ps1
```

A custom-format dump is restored with `pg_restore`, not `psql`:

```powershell
pg_restore --dbname="postgresql://postgres:<NEW_DB_PASSWORD>@db.<NEW_PROJECT_REF>.supabase.co:5432/postgres" `
  --no-owner --no-privileges "backups/academia-<stamp>.dump"
```

The plain-SQL commands in section 2 and section 3 are the alternative when
`pg_dump`/`pg_restore` is not installed. On 18 December 2026 PostgreSQL 17.12 client tools were installed under
`C:\Users\ASUS\AppData\Local\Programs\pgsql-17\pgsql\bin` and added to the user
PATH, so `pg_dump`, `pg_restore` and `psql` are available. The dump itself has
not been taken yet because `.env.local` has no `SUPABASE_DB_URL`; the wrapper
script reports that missing variable before running `pg_dump`. On a fresh
Windows profile, bypass the script execution policy for the run with
`powershell -NoProfile -ExecutionPolicy Bypass -File .\db\backup-database.ps1`.

### If `pg_dump` is not installed

Supabase → **Database → Backups** offers scheduled and on-demand backups on paid
tiers. On the free tier, install PostgreSQL client tools, or use
`npx supabase db dump --linked --schema public -f backups/academia.sql` with the
Supabase CLI after `npx supabase login` and `npx supabase link --project-ref <REF>`.

---

## 3. Restore into a fresh project

Do this once against a throwaway Supabase project so the restore is proven, not
assumed.

```powershell
psql "postgresql://postgres:<NEW_DB_PASSWORD>@db.<NEW_PROJECT_REF>.supabase.co:5432/postgres" `
  --set ON_ERROR_STOP=1 --file="backups/academia-<stamp>.sql"
```

Then:

1. Supabase → **Authentication** → recreate the five accounts. The seed scripts
   create the profiles; Auth users are not in the dump.
2. Supabase → **Storage** → create the private `documents` bucket and re-upload
   any evidence files that must survive.
3. Vercel → set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY` and the AI variables to the new project.
4. Run the verification below.

## 4. Verify the restore

```sql
select student_no, percentage, below_threshold
from attendance_stats
join profiles on profiles.id = attendance_stats.student_id
order by student_no;
```

Expected demo values: 50.00 %, 100.00 % and 75.00 %, with only the first below
threshold.

```sql
select count(*) from public.notices;
select count(*) from public.quiz_attempts;
select count(*) from public.ai_requests;
```

Then sign in as a student and confirm the dashboard, a notice and a quiz attempt
look the same as before. Finish with `node db/rls-harness.mjs` — a restore that
loses a policy is not a restore.

## 5. Schedule

- Backup after every migration and before every demo rehearsal.
- Keep the last three files; older ones can be deleted.
- Record each backup in `docs/qa-report.md` with the date and the file name.
