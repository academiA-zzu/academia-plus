<#
  One-command finish for the live setup — Fahim, proposal section 7.

  Before running:
    1. Fill .env.local (Supabase URL, anon key, service-role key, SUPABASE_DB_URL)
    2. Fill db/identity-data.local.json with the real document details
    3. Optional: AI_API_KEY when DeepSeek has credit

  Then, from the repository root:
      .\scripts\finish-setup.ps1

  What it does, in order:
    a. applies the six SQL migrations with psql (or prints the dashboard steps)
    b. seeds the identity records
    c. runs the RLS harness and saves docs/rls-report.md
    d. checks the live AI model when a key is present
    e. takes a pg_dump backup into backups\

  Every step reports what happened. A missing optional tool is a warning, not a
  silent skip.
#>

param(
  [switch]$SkipMigrations,
  [switch]$SkipBackup
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

$envFile = Join-Path $root ".env.local"
if (-not (Test-Path $envFile)) {
  throw ".env.local is missing. Copy .env.example to .env.local and fill it first."
}

# Load .env.local into this process only.
foreach ($line in Get-Content $envFile) {
  if ($line -match "^\s*#" -or $line -notmatch "=") { continue }
  $name, $value = $line -split "=", 2
  [Environment]::SetEnvironmentVariable($name.Trim(), $value.Trim(), "Process")
}

foreach ($name in @("NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_ANON_KEY", "SUPABASE_SERVICE_ROLE_KEY")) {
  if (-not [Environment]::GetEnvironmentVariable($name, "Process")) {
    throw "$name is empty in .env.local"
  }
}

Write-Host "`n=== 1. Migrations ===" -ForegroundColor Cyan
$psql = Get-Command psql -ErrorAction SilentlyContinue
if ($SkipMigrations) {
  Write-Host "Skipped by -SkipMigrations."
} elseif ($env:SUPABASE_DB_URL -and $psql) {
  foreach ($file in @("db/schema.sql", "db/student-modules.sql", "db/fahim-attendance-quiz.sql", "db/kenza-ai-documents.sql", "db/account-control.sql", "db/identity-access-correction.sql")) {
    Write-Host "Applying $file"
    & psql $env:SUPABASE_DB_URL --set ON_ERROR_STOP=1 --file=$file
    if ($LASTEXITCODE -ne 0) { throw "$file failed. Fix the SQL error, then run again." }
  }
} else {
  Write-Host "psql or SUPABASE_DB_URL is missing. Run these six files in Supabase -> SQL Editor instead:"
  Write-Host "  db/schema.sql`n  db/student-modules.sql`n  db/fahim-attendance-quiz.sql`n  db/kenza-ai-documents.sql`n  db/account-control.sql`n  db/identity-access-correction.sql"
}

Write-Host "`n=== 2. Identity records ===" -ForegroundColor Cyan
$identity = Join-Path $root "db/identity-data.local.json"
if (-not (Test-Path $identity)) {
  Write-Host "db/identity-data.local.json is missing. Copy the example and fill it."
} elseif (Select-String -Path $identity -Pattern "FILL_|REPLACE_" -Quiet) {
  Write-Host "Still has FILL_ placeholders. Fill the real passport, visa and permit details, then run again."
} else {
  npx tsx db/seed-student-documents.ts
}

Write-Host "`n=== 3. Row Level Security report ===" -ForegroundColor Cyan
node db/rls-harness.mjs --out docs/rls-report.md
Write-Host "Evidence saved to docs/rls-report.md"

Write-Host "`n=== 4. Live AI model ===" -ForegroundColor Cyan
if ($env:AI_API_KEY) {
  node scripts/check-ai.mjs
} else {
  Write-Host "No AI_API_KEY yet. EMA and notice summaries use the rule-based fallback."
  Write-Host "When DeepSeek is topped up, set AI_API_KEY here and in Vercel, then run: node scripts/check-ai.mjs"
}

Write-Host "`n=== 5. Backup ===" -ForegroundColor Cyan
if ($SkipBackup) {
  Write-Host "Skipped by -SkipBackup."
} elseif ($env:SUPABASE_DB_URL) {
  & (Join-Path $root "db/backup-database.ps1")
} else {
  Write-Host "SUPABASE_DB_URL is empty, so no dump was taken. Add it and run db/backup-database.ps1."
}

Write-Host "`nDone. Attach docs/rls-report.md and the check-ai output to the proposal evidence." -ForegroundColor Green
