<#
.SYNOPSIS
  Safe compliance cleanup script for restricted competition datasets and trained model artifacts.
  Organiser deletion deadline: 31 January 2027.

.DESCRIPTION
  Defaults to -DryRun so nothing is deleted accidentally.
  Run with -Execute only after confirming you no longer need local training artifacts.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\cleanup_competition_data.ps1
  powershell -ExecutionPolicy Bypass -File scripts\cleanup_competition_data.ps1 -Execute
#>
param(
  [switch]$Execute
)

$ErrorActionPreference = "Stop"
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")

$Targets = @(
  "backend\data\raw",
  "backend\data\local_processed",
  "backend\data\confidential",
  "backend\ml\local_artifacts",
  "backend\ml\local_mapping.json",
  "backend\ml\artifacts\model.joblib",
  "backend\uploads",
  "backend\urjasathi.db"
)

Write-Host "=== URJASATHI Compliance Cleanup (Deadline: 31 Jan 2027) ===" -ForegroundColor Cyan
Write-Host ("Mode: " + $(if ($Execute) { "EXECUTE (will delete)" } else { "DRY RUN (no files deleted)" }))

foreach ($rel in $Targets) {
  $full = Join-Path $RepoRoot $rel
  if (Test-Path $full) {
    if ($Execute) {
      Remove-Item -Path $full -Recurse -Force
      Write-Host "DELETED: $rel" -ForegroundColor Yellow
    } else {
      Write-Host "WOULD DELETE: $rel"
    }
  } else {
    Write-Host "ABSENT: $rel" -ForegroundColor DarkGray
  }
}

if (-not $Execute) {
  Write-Host "`nRe-run with -Execute to actually delete the items above." -ForegroundColor Cyan
}
