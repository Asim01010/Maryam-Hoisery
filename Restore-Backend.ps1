param([Parameter(Mandatory=$true)][string]$BackendPath,[Parameter(Mandatory=$true)][string]$BackupPath,[switch]$Apply)
$ErrorActionPreference = "Stop"
$target=(Resolve-Path -LiteralPath $BackendPath).Path
$backup=(Resolve-Path -LiteralPath $BackupPath).Path
$manifest=Get-Content -LiteralPath (Join-Path $backup "manifest.json") -Raw | ConvertFrom-Json
foreach($item in $manifest){
  $dest=Join-Path $target $item.path
  if($item.existed){Write-Host "RESTORE $($item.path)"; if($Apply){Copy-Item -LiteralPath (Join-Path $backup $item.path) -Destination $dest -Force}}
  else{Write-Host "REMOVE ADDED FILE $($item.path)"; if($Apply -and (Test-Path -LiteralPath $dest -PathType Leaf)){Remove-Item -LiteralPath $dest}}
}
Write-Host "Rollback affects source files only, not MongoDB data. Without -Apply this is a preview."
