param(
  [switch]$NoBump
)

$ErrorActionPreference = "Stop"
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

$flutterBin = "C:\Users\DELL\develop\flutter\bin"
if (Test-Path $flutterBin) {
  $env:PATH = "$flutterBin;" + $env:PATH
}

$pubspecPath = Join-Path $root "pubspec.yaml"
$lines = Get-Content $pubspecPath
$version = "1.0.0"
$versionCode = 1

if (-not $NoBump) {
  for ($i = 0; $i -lt $lines.Count; $i++) {
    if ($lines[$i] -match '^version:\s*(\d+\.\d+\.\d+)\+(\d+)\s*$') {
      $version = $matches[1]
      $versionCode = [int]$matches[2] + 1
      $lines[$i] = "version: ${version}+${versionCode}"
      Set-Content -Path $pubspecPath -Value $lines -Encoding utf8
      break
    }
  }
  Write-Host "Bumped to version $version (versionCode $versionCode)"
} else {
  foreach ($line in $lines) {
    if ($line -match '^version:\s*(\d+\.\d+\.\d+)\+(\d+)') {
      $version = $matches[1]
      $versionCode = [int]$matches[2]
      break
    }
  }
  Write-Host "Version unchanged: $version (versionCode $versionCode)"
}

flutter pub get
# Phone ABIs only (avoids x64 emulator slice; helps some WDAC setups).
$webClientId = "1065919782668-lbp0coutieliauqh9a1srgb22q00fboi.apps.googleusercontent.com"
flutter build apk --release --target-platform android-arm,android-arm64 `
  --dart-define=GOOGLE_SERVER_CLIENT_ID=$webClientId

$apkDir = Join-Path $root "build\app\outputs\flutter-apk"
$apk = Get-ChildItem $apkDir -Filter "app-release.apk" | Select-Object -First 1
if (-not $apk) {
  $apk = Get-ChildItem $apkDir -Filter "*.apk" | Select-Object -First 1
}
if (-not $apk) { throw "Release APK not found under $apkDir" }

$dest = Join-Path $root "dist"
New-Item -ItemType Directory -Force -Path $dest | Out-Null

$tag = "v${version}-c${versionCode}-release"
$versioned = Join-Path $dest "homestay-pg-${tag}.apk"
$latest = Join-Path $dest "homestay-pg-release.apk"
Copy-Item $apk.FullName $versioned -Force
Copy-Item $versioned $latest -Force

$logPath = Join-Path $dest "builds.log"
$stamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
$sizeMb = [math]::Round((Get-Item $versioned).Length / 1MB, 1)
Add-Content -Path $logPath -Value "$stamp`t$tag`t${sizeMb} MB`t$versioned"

Write-Host ""
Write-Host "Versioned APK: $versioned"
Write-Host "Latest alias:  $latest"
Write-Host "Size MB:       $sizeMb"
Write-Host "Log:           $logPath"
