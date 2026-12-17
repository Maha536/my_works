# Load once per PowerShell session before Android builds.
$env:JAVA_HOME = "C:\Program Files\Microsoft\jdk-17.0.21.21-hotspot"
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:GRADLE_USER_HOME = "C:\gradle-home"
$env:TEMP = "C:\tmp"
$env:TMP = "C:\tmp"
foreach ($dir in @($env:GRADLE_USER_HOME, $env:TEMP)) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
}
$prepend = @(
  "$env:JAVA_HOME\bin",
  "$env:ANDROID_HOME\platform-tools",
  "$env:ANDROID_HOME\cmdline-tools\latest\bin"
) -join ";"
if ($env:Path -notlike "*$env:JAVA_HOME\bin*") {
  $env:Path = "$prepend;$env:Path"
}
