param([string]$Log = "C:\tmp\apk-build.log")
$ErrorActionPreference = "Continue"
function Log($msg) { $msg | Tee-Object -FilePath $Log -Append }
Log "=== APK build started $(Get-Date) ==="
Set-Location "C:\Users\DELL\panchayat-voter-app"
. .\tools\android-env.ps1
try {
  if (-not (Test-Path android)) {
    Log "Running expo prebuild..."
    npx expo prebuild --platform android --clean 2>&1 | Tee-Object -FilePath $Log -Append
  }
  Push-Location android
  Log "Running gradlew assembleRelease..."
  .\gradlew.bat assembleRelease --no-daemon 2>&1 | Tee-Object -FilePath $Log -Append
  Pop-Location
  $apk = Get-ChildItem "android\app\build\outputs\apk\release\*.apk" -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($apk) {
    New-Item -ItemType Directory -Force dist | Out-Null
    Copy-Item $apk.FullName "dist\panchayat-voters-release.apk" -Force
    Log "SUCCESS: dist\panchayat-voters-release.apk ($([math]::Round($apk.Length/1MB,1)) MB)"
    exit 0
  }
  Log "FAILED: APK not found"
  exit 1
} catch {
  Log "ERROR: $_"
  exit 1
}
