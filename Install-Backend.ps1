param(
    [Parameter(Mandatory=$true)][string]$BackendPath,
    [switch]$Apply
)
$ErrorActionPreference = "Stop"
$target = (Resolve-Path -LiteralPath $BackendPath).Path
$source = Join-Path $PSScriptRoot "backend-overlay"
$required = @("package.json","server.js","src/app.js","src/config/env.js",
"src/modules/users/users.model.js","src/modules/auth/auth.routes.js",
"src/modules/auth/auth.service.js","src/modules/auth/session.model.js",
"src/middleware/auth.middleware.js","src/utils/ApiError.js")
foreach ($item in $required) {
    $p = Join-Path $target $item
    if (!(Test-Path -LiteralPath $p -PathType Leaf) -or (Get-Item -LiteralPath $p).Length -eq 0) {
        throw "Required existing file missing or empty: $item. Nothing has been changed."
    }
}
$files = @(Get-ChildItem -LiteralPath $source -Recurse -File)
Write-Host "Target: $target"
foreach ($f in $files) {
    $rel = $f.FullName.Substring($source.Length).TrimStart([char]'\',[char]'/')
    $dest = Join-Path $target $rel
    $kind = if (Test-Path -LiteralPath $dest) { "REPLACE (backup)" } else { "ADD" }
    Write-Host "$kind : $rel"
}
if (!$Apply) { Write-Host "Preview only. Run again with -Apply after stopping the backend."; return }
$backup = Join-Path (Split-Path $target -Parent) ("backend-backup-" + (Get-Date -Format "yyyyMMdd-HHmmss-fff"))
New-Item -ItemType Directory -Path $backup | Out-Null
$manifest = @()
# Complete all backups before copying replacements.
foreach ($f in $files) {
    $rel = $f.FullName.Substring($source.Length).TrimStart([char]'\',[char]'/')
    $dest = Join-Path $target $rel
    $existed = Test-Path -LiteralPath $dest -PathType Leaf
    if ($existed) {
        $b = Join-Path $backup $rel
        New-Item -ItemType Directory -Path (Split-Path $b -Parent) -Force | Out-Null
        Copy-Item -LiteralPath $dest -Destination $b -Force
    }
    $manifest += [pscustomobject]@{path=$rel;existed=$existed}
}
$manifest | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath (Join-Path $backup "manifest.json") -Encoding UTF8
foreach ($f in $files) {
    $rel = $f.FullName.Substring($source.Length).TrimStart([char]'\',[char]'/')
    $dest = Join-Path $target $rel
    New-Item -ItemType Directory -Path (Split-Path $dest -Parent) -Force | Out-Null
    Copy-Item -LiteralPath $f.FullName -Destination $dest -Force
}
Write-Host "Installed $($files.Count) source files. Backup: $backup" -ForegroundColor Green
Write-Host "Your .env, package.json, users, authentication, sessions, uploads and frontend were not overwritten."
