param(
  [ValidateSet("debug", "release")]
  [string]$Variant = "release",
  [switch]$NoBump,
  [switch]$BumpPatch
)

$ErrorActionPreference = "Stop"
Set-Location (Split-Path $PSScriptRoot -Parent)
. "$PSScriptRoot\android-env.ps1"

Write-Host "JAVA_HOME=$env:JAVA_HOME"

$version = "0.0.0"
$versionCode = 0
if (-not $NoBump) {
  $bumpArgs = @("$PSScriptRoot\bump-version.js")
  if ($BumpPatch) { $bumpArgs += "--patch" }
  $verJson = & node @bumpArgs
  $ver = $verJson | ConvertFrom-Json
  $version = $ver.version
  $versionCode = $ver.versionCode
  Write-Host "App version: $version (versionCode $versionCode)"
} else {
  $app = Get-Content "app.json" -Raw | ConvertFrom-Json
  $version = $app.expo.version
  $versionCode = [int]$app.expo.android.versionCode
  Write-Host "App version (unchanged): $version (versionCode $versionCode)"
}

if (-not (Test-Path "android")) {
  Write-Host "Generating native Android project..."
  npx expo prebuild --platform android --clean
}

$androidDir = Join-Path (Get-Location) "android"
$gradle = Join-Path $androidDir "gradlew.bat"
Push-Location $androidDir
try {
  if ($Variant -eq "release") {
    & $gradle assembleRelease
    $apk = Get-ChildItem "app\build\outputs\apk\release" -Filter "*.apk" | Select-Object -First 1
  } else {
    & $gradle assembleDebug
    $apk = Get-ChildItem "app\build\outputs\apk\debug" -Filter "*.apk" | Select-Object -First 1
  }
} finally {
  Pop-Location
}

if (-not $apk) { throw "APK not found after build." }

$dest = Join-Path (Get-Location) "dist"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

$tag = "v${version}-c${versionCode}-${Variant}"
$versioned = Join-Path $dest "panchayat-voters-${tag}.apk"
Copy-Item $apk.FullName $versioned -Force

$latest = Join-Path $dest "panchayat-voters-${Variant}.apk"
Copy-Item $versioned $latest -Force

$logPath = Join-Path $dest "builds.log"
$stamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$sizeMb = [math]::Round((Get-Item $versioned).Length / 1MB, 1)
Add-Content -Path $logPath -Value "$stamp`t$tag`t${sizeMb} MB`t$versioned"

Write-Host ""
Write-Host "Versioned APK:" $versioned
Write-Host "Latest alias:" $latest
Write-Host "Size MB:" $sizeMb
Write-Host "Log:" $logPath
