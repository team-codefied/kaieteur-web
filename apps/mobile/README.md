# Kaieteur mobile app (beta)

A native-packaged app built with Astro (static output), Solid 2, Tailwind 4 and Capacitor 9. It is its own single-page app with its own screens and navigation. It does **not** load the website in a WebView. It talks to the demo API through the shared client in `packages/shared/src/api-client.ts`.

## Run it in a browser (fastest)

From the repository root, start the API, then the app:

```powershell
pnpm dev:api
```

```powershell
pnpm dev:mobile
```

Open http://localhost:4322 and use your browser's device toolbar at phone size (about 375 × 812). Sign in with the demo member:

| Email | Password |
| --- | --- |
| daniel@kaieteur.demo | `Kaieteur2026!` |

The sign-in screen has a "Fill in demo details" button. You can also create a new account, which takes you through onboarding.

## Build the Android app

Requirements: JDK 21, the Android SDK (platform 37 and build tools), and `local.properties` in `apps/mobile/android` pointing at the SDK (`sdk.dir=...`). Android Studio creates that file for you.

```powershell
pnpm --filter @kaieteur/mobile android:apk
```

This builds the web assets, copies them into the Android project (`cap sync`) and runs `gradlew assembleDebug`. The debug APK is written to `apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`.

Install it on a running emulator or a phone with USB debugging enabled:

```powershell
adb install -r apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

Debug builds allow WebView debugging: with the app open, visit `chrome://inspect` in desktop Chrome to see its console and network requests.

To open the project in Android Studio instead:

```powershell
pnpm --filter @kaieteur/mobile android:open
```

### Which API does the app use?

In order of priority:

1. **Settings → Server address** inside the app (a developer setting, also reachable from the "Can't reach Kaieteur" screen).
2. `PUBLIC_API_URL` at build time (`apps/mobile/.env`, see `.env.example`).
3. Auto-detect: `http://10.0.2.2:8787` on the Android emulator (the host machine), `http://localhost:8787` on iOS, and the page's own host on port 8787 in a browser.

On a **physical phone**, run the API on your computer and set the server address to your computer's local network IP, for example `http://192.168.1.20:8787`. Phone and computer must be on the same network, and the firewall must allow port 8787.

The beta API is plain HTTP, so the Android app currently allows cleartext traffic (`android:usesCleartextTraffic` and `androidScheme: 'http'`). Remove both once the API is served over HTTPS.

## iOS

The iOS platform has **not** been added, built or tested. It needs a Mac with Xcode: `pnpm exec cap add ios`, then `pnpm exec cap open ios`. The code avoids Android-only APIs, but nothing has been verified on iOS.

## What is real and what is simulated in the app

| Feature | Status |
| --- | --- |
| Accounts, sign-in, sessions, onboarding | Real (demo API, scrypt-hashed passwords, bearer tokens kept in Capacitor Preferences) |
| Feed, posts, photos, likes, comments, saves, shares, reports | Real, stored by the API. Photos are resized on the device and uploaded to the API (`/uploads`) |
| Stories | Real, expire after 24 hours |
| Follow, profiles, edit profile, settings | Real |
| Communities: join, leave, private join requests | Real. Requests wait for an admin (dashboard, Phase 3) |
| Events: RSVP, create event | Real. New events are `pending` until a moderator approves them. **No ticket payments** |
| Messages | Real, but **not realtime**: an open chat checks for new messages every 5 seconds |
| Notifications | In-app only. **Push notifications are not connected** |
| Trip planner | Generates itineraries from **templates** and the destination/experience data. It is **not AI** |
| Create Ad | Saved with status "in review". **No payment is taken and ads never run** |
| Premium | Not available. The screen says so |
| Google / Apple / Facebook sign-in | **Not connected.** The buttons explain this and point to email sign-in |
| Forgot password | **No reset email.** The screen points to support |
| Language, currency | Saved. The app stays in English; prices are not converted |
| Dark mode | Not implemented. The setting says so |
| Delete account | Deactivates the account, removes sign-in and hides content. Permanent deletion is a manual job |

## Testing status

- Tested in Chromium at 375 × 812 against the demo API: every screen, plus like, comment, follow, join, RSVP, message, post, event, trip, settings, password change validation, sign-out and sign-up with onboarding.
- Android: the debug APK was installed on an Android 16 (API 36) emulator and tested against the demo API at `10.0.2.2:8787`: launch splash, sign-in, feed and images, like, the hardware back button, the native share sheet, taking a photo with the camera and posting it, and staying signed in after the app is force-stopped and relaunched. Not yet tested on a physical phone, and the gallery picker has only been tested in the browser.
- iOS: not built or tested.
