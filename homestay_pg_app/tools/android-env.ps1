# Optional JDK discovery for Gradle (Flutter usually bundles JDK).
$candidates = @(
  "$env:JAVA_HOME",
  "C:\Program Files\Android\Android Studio\jbr",
  "C:\Program Files\Microsoft\jdk-17*",
  "C:\Program Files\Eclipse Adoptium\jdk-17*"
) | Where-Object { $_ -and (Test-Path $_) }

foreach ($c in $candidates) {
  if (Test-Path $c) {
    $env:JAVA_HOME = $c
    break
  }
}
