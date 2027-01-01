# Makes the key that signs Next Chapter for Google Play. Run it once: powershell -File android\make-key.ps1
# The password is made up here, saved next to the key, and never shown. Neither file goes to GitHub.
$ErrorActionPreference = 'Stop'
$key = Join-Path $PSScriptRoot 'next-chapter-upload.jks'
$settings = Join-Path $PSScriptRoot 'keystore.properties'
if ((Test-Path $key) -or (Test-Path $settings)) { throw 'There is a key already. Nothing was changed.' }

$keytool = @("$env:JAVA_HOME\bin\keytool.exe", 'C:\Program Files\Android\Android Studio\jbr\bin\keytool.exe') | Where-Object { Test-Path $_ } | Select-Object -First 1
if (-not $keytool) { throw 'keytool was not found. Install Android Studio or a JDK.' }

$bytes = New-Object byte[] 24
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
$env:NC_KEY_PASSWORD = [Convert]::ToBase64String($bytes) -replace '[+/=]', 'x'
try {
    & $keytool -genkeypair -keystore $key -alias upload -keyalg RSA -keysize 4096 -validity 10950 -dname 'CN=Next Chapter, O=AfterThought' -storepass:env NC_KEY_PASSWORD -keypass:env NC_KEY_PASSWORD
    if ($LASTEXITCODE -ne 0) { throw 'keytool could not make the key.' }
    [IO.File]::WriteAllText($settings, "storeFile=next-chapter-upload.jks`nstorePassword=$env:NC_KEY_PASSWORD`nkeyAlias=upload`nkeyPassword=$env:NC_KEY_PASSWORD`n")
    & $keytool -list -v -keystore $key -alias upload -storepass:env NC_KEY_PASSWORD | Select-String 'SHA1:'
} finally { Remove-Item Env:NC_KEY_PASSWORD }
Write-Host 'Done. Back up next-chapter-upload.jks and keystore.properties somewhere safe.'
