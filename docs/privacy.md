# Privacy and safety

Next Chapter has no ads and no tracking. This page explains what it stores and what protects it. The formal version is the
[privacy policy](https://nextchapter-app.mihirnagda.in/privacy).

## What it connects to

| | When | What is sent |
|---|---|---|
| Firebase Authentication | When you sign in | Your email, and your name and photo if you use Google |
| Cloud Firestore | While you use Next Chapter | Your books |
| Open Library | While you type the title of a new book | The words you type |
| Wherever a cover is kept | When a cover from the web is shown | What any website receives, such as your IP address |
| Netlify, the website's host | When you open the website | The same |
| Netlify, again | Only if you turn on reminders in a browser | Titles and dates of books still due, your time zone and hour, and your browser's notification address |
| The feedback relay, on Cloudflare | Only when you send feedback | What you wrote, the version, and your browser. Nothing from your account |

## What it keeps

| | Where |
|---|---|
| Your account and books | Firestore, in a project only Next Chapter's maker manages |
| A copy, so it works offline | On your device, until you sign out |
| Reminders in a browser | On Netlify, until you turn them off |
| Reminders in the Android app | On your phone. They are never sent anywhere |

## How it is protected

- **In transit**, everything is encrypted with HTTPS. Reminders are also encrypted for your browser alone, so the service that carries them can't read them.
- **Firestore's rules** let an account reach only its own books. The rules are [public](../firestore.rules), and [tested](../tests/rules.emulator.mjs).

Your books are not end-to-end encrypted. Next Chapter's maker manages the database, and could look inside it.

## Feedback is public

What you send from **Settings > Send feedback** becomes a public page on GitHub. To keep out floods, the relay counts messages for each address in a
scrambled form that changes every day. It never stores the address itself.

## What you control

- **Reminders** are off until you turn them on.
- **Save as a spreadsheet** gives you everything you have put in.
- **Delete account** removes your books, reminders and account. [How to do it](https://nextchapter-app.mihirnagda.in/data-deletion)
