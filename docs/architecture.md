# How Next Chapter works

In short: Next Chapter is one app that runs in two places. The website and the Android app share the same screens and the same code, your device decides
what to read next, and Firebase looks after sign-in and storage.

<img src="images/overview.svg" width="100%" alt="The website and the Android app run the same Next Chapter app, which uses Firebase for sign-in and books, and Netlify for reminders in a browser.">

The only code that runs on a server sends reminders to browsers and passes on feedback. Everything else happens on your device.

## System design

The numbers are the steps under [Follow a book](#follow-a-book).

<img src="images/architecture.svg" width="100%" alt="Next Chapter in layers: screens, shared state, rules and the copy on the device, with Firestore below and browser and Android features beside them.">

Four ideas shape it:

- **One copy of the truth.** [`DatabaseContext`](../src/context/DatabaseContext.tsx) listens to your books, and every screen draws from it.
- **Worked out, never stored.** What comes next, days left and daily pace are worked out each time, so they can't go stale.
- **Rules are kept apart from everything else.** [`books`](../src/lib/books.ts) and [`reminders`](../src/lib/reminders.ts) have no screens and no network in
  them, which makes them easy to test.
- **The device's copy comes first.** Changes are saved there, shown at once, and sent when there is a connection.

## Follow a book

| | What happens | Where |
|---|---|---|
| **1. Add** | You type a title, and Open Library suggests matches | [`BookForm`](../src/components/BookForm.tsx), [`lookup`](../src/lib/lookup.ts) |
| **2. Place** | Its stage and date decide where it belongs in the queue | [`books`](../src/lib/books.ts) |
| **3. Save** | It goes into the device's own copy, and the app carries on | [`DatabaseContext`](../src/context/DatabaseContext.tsx) |
| **4. Sync** | Firestore checks that it is yours, then stores it | [`firestore.rules`](../firestore.rules) |
| **5. Show** | Every open screen updates, on all your devices, and reminders are planned again | [`ReminderSync`](../src/components/ReminderSync.tsx) |

## What comes next

A pinned book, then the one due soonest, then the one already started.

Due soonest beats "most reading per day". Otherwise a book that is 95% read and due tomorrow would lose to a long one due in two weeks.

**Dates are plain text**, such as `2027-01-04`, and are never read in a time zone. Version 1 did that, and every deadline in the Americas was a day early.

## What is stored

One collection, `arcs`, with one record for each book. Every record carries its owner's ID.

People see one path. It is kept in two older fields, so books from version 1 needed no conversion:

| Stage | `readingStatus` | `reviewStatus` |
|---|---|---|
| To read | `To Read` | `Not Started` |
| Reading | `Currently Reading` | `Not Started` |
| To review | `Finished` | `Not Started` or `Drafted` |
| Sent | `Finished` | `Submitted` |
| Posted | `Finished` | `Published` |
| Did not finish | `DNF` | Any |

Covers you upload are shrunk on the device and stored in the record itself, because Firestore allows 1 MiB for each.

## Website and Android

[Capacitor](https://capacitorjs.com) puts the finished website inside an Android app. The files are packed in, so it opens without a connection.
[`native`](../src/lib/native.ts) and [`NativeApp`](../src/components/NativeApp.tsx) hold what differs:

| | In a browser | In the Android app |
|---|---|---|
| **Google sign-in** | A Google window | The phone's own account list |
| **Reminders** | Sent by Netlify every hour | Kept by the phone itself. [More](notifications.md) |
| **Spreadsheet** | A download | The phone's share sheet |
| **Offline** | The [service worker](../public/sw.js) saves every page | Everything is in the app |
| **Back button** | The browser's | Closes a dialog, goes back, or leaves from Home |

## Moving between screens

The browser's own [view transitions](https://developer.mozilla.org/docs/Web/API/View_Transition_API) do the work, so there is no animation library:

- Going deeper slides one way, and coming back the other. Screens with one job, such as adding a book, rise like a sheet.
- A book's cover travels from the list into its page, and back.
- Cards glide to their new place when a book moves.

[`motion`](../src/lib/motion.ts) also remembers the way you came, because browsers don't animate their own back button. A browser without view transitions
simply changes the screen.

## When things go wrong

| What happens | What Next Chapter does |
|---|---|
| There is no connection | Saves on the device and carries on |
| You sign out with changes that were never sent | Warns you first |
| You move a book by mistake | Offers **Undo** |
| A cover can't be loaded | Draws one |
| Open Library doesn't answer | Shows no suggestions. You can still type everything |
| Feedback can't be sent | Keeps your text, and offers GitHub or email instead |
| A browser drops its notification address | The next hourly run removes it |
| The phone restarts | Android puts the reminders back |

To find your way around the code, see [Contributing](../CONTRIBUTING.md#where-things-are).
