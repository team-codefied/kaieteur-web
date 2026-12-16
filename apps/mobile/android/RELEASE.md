# Google Play release

## 1. Make the signing key (once)
Run in `apps/mobile/android`. You will be asked for a password and your details.

```powershell
& "$env:ProgramFiles\Android\Android Studio\jbr\bin\keytool.exe" -genkeypair -v -keystore kaieteur-release.jks -alias kaieteur -keyalg RSA -keysize 2048 -validity 10000
```

Back up `kaieteur-release.jks` and its password somewhere safe. Never commit them.

## 2. Tell the build where it is
Create `apps/mobile/android/keystore.properties`:

```
storeFile=kaieteur-release.jks
storePassword=YOUR_PASSWORD
keyAlias=kaieteur
keyPassword=YOUR_PASSWORD
```

## 3. Build

```powershell
pnpm --filter @kaieteur/mobile android:release
```

Upload `app/build/outputs/bundle/release/app-release.aab` in Play Console.
Raise `versionCode` in `app/build.gradle` for every new upload.
