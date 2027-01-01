# How it works

Next.js 16 and React 19, hosted on Netlify. Every page is built ahead of time and runs in the browser. Accounts and books live in Firebase.

```
Browser ── books, sign-in ──> Firebase (Auth, Firestore)
   │
   ├── title suggestions ───> Open Library
   │
   └── reminder schedule ───> Netlify function "push" ──> Netlify Blobs
                                                             │
Browser <── notification ── browser's push service <── "remind", every hour
```

## Where things are

| Path | What |
|---|---|
| `src/lib/books.ts` | The rules: stages, days left, pace, what comes next. No browser or Firebase code |
| `src/lib/reminders.ts` | Who is reminded of what, and when. Used by the app and the functions |
| `src/context/` | Sign-in and the live list of books |
| `src/components/`, `src/app/` | Screens |
| `netlify/functions/` | `push` turns reminders on and off, `remind` sends them |
| `relay/` | Turns feedback into GitHub issues. See [Feedback](feedback.md) |
| `public/sw.js` | Offline pages and showing notifications |
| `firestore.rules` | A copy of the live rules: each account reaches only its own books |

## Stages

People see one path. It is saved in two older fields, so books from version 1 need no conversion.

| Stage | `readingStatus` | `reviewStatus` | Deadline |
|---|---|---|---|
| To read | To Read | | Counts |
| Reading | Currently Reading | | Counts |
| To review | Finished | Not Started or Drafted | Counts |
| Sent | Finished | Submitted | Met |
| Posted | Finished | Published | Met |
| Did not finish | DNF | | None |

Dates are plain `YYYY-MM-DD` text. They are never read in the local time zone, because that made every deadline a day early in the Americas.

## What comes next

A pinned book, then the one due soonest, then the one already started. Due soonest beats "most reading per day": otherwise a book that is 95% read and due tomorrow would lose to a long one due in two weeks.

## Offline

Firestore keeps the books on the device and sends changes later. Its promises wait for the server, so the app never waits for them. The service worker saves every page and its code when it is installed. Signing out clears the saved books.

## Reminders

The app sends the titles and dates of books still due, the time zone and the chosen hour. `push` checks the Firebase sign-in and accepts only the addresses of browsers' own push services. `remind` runs every hour and sends what is due where it is that hour.

The key pair that signs the pushes is made on first use and kept in Netlify Blobs, so there is nothing to set up. Deleting the `reminder-settings` store makes a new pair, and everyone would have to turn reminders on again.
