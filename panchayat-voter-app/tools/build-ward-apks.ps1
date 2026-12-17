param(
  [int[]]$Wards = @(1, 2, 3, 4, 5, 6, 7, 8, 9, 10),
  [ValidateSet("debug", "release")]
  [string]$Variant = "release"
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

Write-Host "Ward APK build: keeps full roll backup at assets/roll.full.sqlite"
Write-Host "Each APK contains ONLY that ward's voters (same app package — one ward APK per phone)."

foreach ($w in $Wards) {
  Write-Host "`n=== Ward $w ==="
  & python "$PSScriptRoot/filter_roll_ward.py" $w
  & "$PSScriptRoot/build-apk-local.ps1" -Variant $Variant -NoBump
  $tag = Get-Content dist/builds.log -Tail 1
  $src = ($tag -split "`t")[-1]
  if (-not (Test-Path $src)) {
    $src = Join-Path $root "dist/panchayat-voters-$Variant.apk"
  }
  $destDir = Join-Path $root "dist/wards"
  New-Item -ItemType Directory -Force -Path $destDir | Out-Null
  $dest = Join-Path $destDir "panchayat-voters-ward$w-$Variant.apk"
  Copy-Item $src $dest -Force
  Write-Host "Ward APK: $dest"
}

& python "$PSScriptRoot/filter_roll_ward.py" --restore
Write-Host "`nFull roll restored. Ward copies are under dist/wards/"