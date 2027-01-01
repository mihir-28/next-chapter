# Contributing to Next Chapter

Issues and pull requests are welcome. Add a test for anything that touches dates, stages or reminders. For the design, see
[How Next Chapter works](docs/architecture.md).

## Run it

You need [Node.js](https://nodejs.org) 22.18 or later, and a [Firebase](https://console.firebase.google.com) project of your own, with **Authentication**
(Google and Email/Password) and **Firestore** turned on.

1. Get the code:

   ```sh
   git clone https://github.com/mihir-28/next-chapter.git
   cd next-chapter
   npm install
   ```

2. Copy `.env.example` to `.env`, and fill in the values from **Firebase > Project settings > Your apps**.
3. Publish the access rules to your project: `firebase deploy --only firestore:rules --project your-project-id`
4. Start it with `npm run dev`, and open `localhost:3000`.

To try it with made-up accounts instead, run `firebase emulators:start --project demo-next-chapter`, and start the app with `NEXT_PUBLIC_EMULATOR=1` and
`NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-next-chapter`.

Reminders in a browser need the Netlify functions, so they only work on the deployed site.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app while you work on it |
| `npm run build` | Builds the website |
| `npm run build:android` | Builds the site as plain files and puts them in the Android project. [The rest](docs/releasing.md#4-build-the-android-app) |
| `npm test` | Tests stages, dates, reminders, the spreadsheet and the feedback relay |
| `npm run test:rules` | Tests the access rules in a local Firestore. Needs the Firebase CLI and Java |
| `npm run lint` | Checks the code for mistakes |
| `python brand/source/build.py` | Makes the logos, icons, banners and brand book again |

## Where things are

| Folder | What is in it |
|---|---|
| `src/app` | The screens, one folder each |
| `src/components` | Shared parts. `ui` has the cards, buttons and fields |
| `src/context` | What every screen shares: the account and the books |
| `src/lib` | The rules. `books` for stages and dates, `reminders` for what to send, `native` for what only Android can do |
| `netlify` | The two functions that send reminders to browsers |
| `relay` | Turns feedback from the app into issues. [How it works](docs/feedback.md) |
| `tests` | The tests |
| `android` | The Android app around the website |
| `brand` | The logo, banners, screens and [brand book](brand/next-chapter-brand-book.pdf) |
| `docs` | [Everything else](docs/README.md) |

Before you change something, it helps to know that:

- **Names differ.** The code says ARC and deadline where the app says book and review date.
- **Never read a date with `new Date("2027-01-04")`.** It moves by a day in some time zones. Use the functions in `books`.
- **Never wait for Firestore to save.** It only answers when there is a connection.
- **Every page is a plain file.** That is how the Android app carries them, so a page can't rely on a server.
- **Full page loads don't work in the Android app.** Use `Link` and the router.
- **Next.js here is version 16**, and differs from older guides. Its own documents are in `node_modules/next/dist/docs`.
- **Motion shows where things went.** Give every new `Link` a direction with `transitionTypes`, from the list in `src/lib/motion.ts`. The looks are at the end of
  `globals.css`, and people who ask their device for less motion get none.
- **Colours and type** come from the brand palette at the top of `src/app/globals.css`, in both themes.
