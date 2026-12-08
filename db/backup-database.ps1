<#
  Database backup — Fahim, proposal section 7 task 5.

  Usage (PowerShell, from the repository root):
      .\db\backup-database.ps1

  Reads .env.local for SUPABASE_DB_URL, the Postgres connection string:
      postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres
  Supabase dashboard -> Project Settings -> Database -> Connection string.

  The dump goes to backups\ (gitignored). pg_dump must be installed; the
  PostgreSQL installer adds it, or use `winget install PostgreSQL.PostgreSQL`.
#>

$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$envFile = Join-Path $root ".env.local"
if (-not (Test-Path $envFile)) { throw ".env.local is missing" }

$connection = $null
foreach ($line in Get-Content $envFile) {
  if ($line -match "^\s*SUPABASE_DB_URL\s*=\s*(.+)$") { $connection = $Matches[1].Trim() }
}
if (-not $connection) {
  throw "Add SUPABASE_DB_URL=postgresql://postgres:<password>@db.<project>.supabase.co:5432/postgres to .env.local"
}

$pgDump = Get-Command pg_dump -ErrorAction SilentlyContinue
if (-not $pgDump) {
  Write-Host "pg_dump was not found. Install PostgreSQL client tools, or use the dashboard:"
  Write-Host "  Supabase -> Project Settings -> Database -> Backups"
  Write-Host "Free tier has no scheduled backups, so this script is the backup."
  exit 1
}

$folder = Join-Path $root "backups"
New-Item -ItemType Directory -Force -Path $folder | Out-Null
$stamp = Get-Date -Format "yyyyMMdd-HHmmss"
$file = Join-Path $folder "academia-$stamp.dump"

Write-Host "Dumping to $file"
& pg_dump $connection --format=custom --no-owner --no-privileges --file=$file
if ($LASTEXITCODE -ne 0) { throw "pg_dump failed with exit code $LASTEXITCODE" }

$size = [math]::Round((Get-Item $file).Length / 1KB, 1)
Write-Host "Backup complete: $file ($size KB)"
Write-Host "Restore steps: docs/backup-restore.md"
Write-Host "Storage files are NOT in this dump. Export the documents bucket separately."
