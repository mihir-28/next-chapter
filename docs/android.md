# Android

Not started. The website comes first.

- **Same setup as Offset:** Capacitor, with the app exported as plain files. Every page is already static, and a book opens at `/book?id=...`, so no address has to change. The redirects in `next.config.ts` have to go in that build.
- **Reminders:** web push does not work inside the Android app. Schedule them on the phone with `src/lib/reminders.ts`, as Offset does.
- **Sign-in:** use the native Google sign-in plugin.
- **App ID:** `com.afterthought.nextchapter`. It can never change after the first upload.
- **Title:** "Next Chapter: ARC Tracker".
- **R8:** turn on code shrinking from the first build.
- **Testing:** personal developer accounts created after 13 November 2023 need 12 testers for 14 days in a row before going public ([Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)). Play Console shows whether this applies. Start early.
- **Account deletion page:** already at `/data-deletion`.
