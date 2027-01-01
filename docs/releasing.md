# Releasing a version

For maintainers. A release has two halves: the website, which updates itself, and the Android app, which goes through Google Play.

## 1. Choose the number

| What changed | Change | Example |
|---|---|---|
| A redesign, or something works very differently | The first number | `2.2.0` to `3.0.0` |
| New features | The second number | `2.1.0` to `2.2.0` |
| Only fixes | The third number | `2.1.0` to `2.1.1` |
| Only documents or tests | No release | |

Set it in three places, and add one to `versionCode` for every upload. Google Play never accepts the same code twice.

```sh
npm version 2.2.0 --no-git-tag-version     # package.json
```

```
version: "2.2.0"                           // src/lib/siteConfig.ts
versionCode 1, versionName "2.2.0"         // android/app/build.gradle
```

## 2. Check it

```sh
npm test
npm run test:rules
npm run lint
```

## 3. Publish the website

Push to `main`. Netlify builds and publishes it within a minute or two.

- If an icon changed, raise the number in `CACHE` in [`sw.js`](../public/sw.js), or people keep the old one.
- If `firestore.rules` changed, publish those too: `firebase deploy --only firestore:rules`.

## 4. Build the Android app

You need `android/app/google-services.json`, and the signing key with `android/keystore.properties`. None are in the repository. **Keep a backup of all three.**
The first time, make the key with `powershell -File android\make-key.ps1`.

```sh
npm run build:android
cd android
./gradlew assembleTrial      # to try on a phone: app/build/outputs/apk/trial/app-trial.apk
./gradlew bundleRelease      # for Google Play:   app/build/outputs/bundle/release/app-release.aab
```

Gradle needs JDK 21 or 22. The trial app is the release, shrunk the same way, but signed with your computer's test key. It can't be installed over the
Google Play version.

**Try it on a real phone first**, because shrinking can break what only Android looks up by name: Google sign-in, a test reminder, tapping it, adding a cover,
and saving a spreadsheet.

**Google sign-in only works if Firebase knows who signed the app.** Three SHA-1 fingerprints belong under **Firebase > Project settings > Your apps >
Android**: your computer's test key, the upload key, and Google Play's own key, from Play Console's app signing page.

## 5. Publish on Google Play

1. In Play Console, create the release and upload the `.aab`.
2. Write the release notes inside `<en-GB>` tags.
3. Save, then send it for review from **Publishing overview**.

The first time, a personal developer account made after 13 November 2023 needs 12 testers for 14 days in a row before the app can go public
([Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)). The account deletion page Google asks for is
`https://nextchapter-app.mihirnagda.in/data-deletion`.

## So far

| Version | What is new |
|---|---|
| `2.0.0` | A new design and logo, one book to read next, reminders, offline use, light and dark |
| `2.1.0` | Sending feedback from the app |
| `2.1.1` | The board moves one lane at a time |
| `2.2.0` | Email sign-in, and the first Android build |
| `2.3.0` | Motion: covers travel, screens slide, and bookmarks fall when you finish |
| `2.3.1` | The sign-in screen fits phones with system bars |
