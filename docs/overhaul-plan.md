# Next Chapter 2.0 plan

Goal: fix what is wrong, give the app its new look, and launch it on Google Play, the way we did with Offset.

Nothing in the app has changed yet. The new brand is in [brand/](../brand/next-chapter-brand-book.pdf).

## The idea

Today the home screen shows six counters and leaves you to work out what to do. Version 2.0 answers one question first: **what should I read next?** It shows one book, when its review is due, and how much to read each day to finish in time.

## 1. Fix first

| Problem | Cause | Fix |
|---|---|---|
| In the US, a book due today shows as 1 day overdue. Every deadline there is a day off. | `getDaysRemaining` in `src/lib/dateUtils.ts` reads the date as UTC | Read it as a local date, and test it in several time zones |
| A finished book says "Completed" even when its review is late. The library also moves it to the bottom. | "Finished reading" is treated as "done" in `ARCCard.tsx`, `library/page.tsx` and `page.tsx` | A book is done only when its review is sent or posted |
| A review you already submitted still counts as overdue on Home | The counters only skip "Published" | One shared rule for "done", used everywhere |
| Cover images between 768 KB and 800 KB can't be saved | They grow when stored as text and pass Firestore's 1 MiB limit | Shrink covers in the browser before saving |
| Moving a finished book back to Reading, then saving, erases its rating, finish date and links | The form blanks hidden fields | Keep the values, just hide them |
| Dropping a book on "To Read" resets its progress and review status with no undo | `handleDrop` in `kanban/page.tsx` | Add undo |
| On the board, dragging is the only way to move a book | No buttons or keyboard option | Add a "Move to" menu |
| Offline, saving gets stuck on "Saving..." and the app may not open | Saves wait for the server, and the service worker skips the app's own code | Use Firestore's offline storage and save the app files |
| Finishing a book from Home early in the morning in India records yesterday's date | It uses the UTC date | Use the existing `getTodayStr` |
| If Google sign-in fails, nothing is shown | The error is never caught | Show a clear message |
| Pinch to zoom is blocked | `userScalable: false` in `layout.tsx` | Remove it |

**Check before launch:** the Firestore security rules are not in this repo, so I can't tell whether one account can read another's books. Add the live rules to the repo and test them with two accounts.

The repo has no tests. The date and "done" rules get tests first, because the whole app depends on them.

## 2. Screens

See [brand/concepts/](../brand/concepts/).

| Screen | Change |
|---|---|
| Welcome | New. Google or email sign-in |
| Home | The next book at the top, then reviews to write, then what is coming up. Replaces the six counters |
| Library | Covers in a grid, with one row of filters. The board becomes a second view here, not its own tab |
| Book | New. Today a tap opens a long form. This shows the book, its date, its next step and your notes |
| Add | Title, author and review date first. Everything else is optional and folded away |
| Settings | New. Reminders, export, feedback, sign out, delete account |

Reading status and review status become one path: **To read, Reading, To review, Sent, Posted**, plus Did not finish. This only changes what people see. The saved data keeps its current fields, so existing books need no conversion.

**How the next book is picked:** late books first, then the one needing the most reading per day, based on progress and days left. You can pin a different one.

## 3. Features

**Add for 2.0**
- Daily pace, such as "12% a day to finish in time"
- Reminders before a review is due
- Cover and author filled in from the title, using a free book database
- Email sign-in with password reset
- Export your books as a spreadsheet file
- Privacy policy, terms and account deletion, which Google Play needs
- Send feedback, which becomes a GitHub issue

**Reuse from Offset:** email sign-in, on-device reminders, the feedback screen and relay, account deletion, the Android setup and the docs layout.

**Leave for later:** Goodreads and StoryGraph import, reading stats, calendar view, publisher tracking, light theme.

## 4. Order of work

Each step is committed separately and leaves the app working.

1. **Rules and tests.** Date fixes, the "done" rule, Firestore rules, offline saving.
2. **Brand.** Colours, fonts, logo, icons, link preview. The service worker's cache name must change too, or people keep seeing the old icons.
3. **Screens.** Home, Library, Book, Add, Welcome, Settings. Phone and computer sizes.
4. **New features.** Pace, reminders, book lookup, export, feedback.
5. **Website release as 2.0.0.** Check it with your real account before Android.
6. **Android.** Same Capacitor setup as Offset. The app must be exported as plain files, so `/edit/[id]` becomes `/book?id=...`.
7. **Google Play.** Listing, screenshots, Data safety form, testing, launch.
8. **Docs.** New README, guide, architecture, privacy and releasing pages.

## 5. Google Play

**Start testing early, because it may set the launch date.** Personal developer accounts created after 13 November 2023 need 12 testers who stay opted in for 14 days in a row before an app can go public ([Google's rule](https://support.google.com/googleplay/android-developer/answer/14151465)). Play Console will show whether this applies to your account and this app.

- App ID: `com.afterthought.nextchapter`. It can never be changed after the first upload.
- Title: "Next Chapter: ARC Tracker". A quick search found no app with the same name, but there is one called Chapter and one called ChapterLog. This was not a trademark check.
- Turn on R8 code shrinking from the first build, so Offset's code optimisation warning doesn't come up here.
- Play needs an account deletion page on the website as well as in the app.

## 6. Needs your answer

1. **Board:** is it fine as a view inside Library, or do you want it as its own tab?
2. **Sent reviews:** does sending a review to the publisher stop the deadline? This plan assumes yes.
