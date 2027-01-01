# Reminders

<img src="images/review-date.svg" width="100%" alt="A review due on 4 January reminds you on 1, 3, 4 and 5 January. Sending the review stops the rest.">

[`reminders`](../src/lib/reminders.ts) decides what to send and when, for both sides. Books that are sent, posted or not finished get none.

## In a browser

A browser can't schedule anything for later, so Netlify sends these:

```
app  ──>  push  ──>  Netlify Blobs  ──>  remind, every hour  ──>  the browser's push service  ──>  you
```

- [`push`](../netlify/functions/push.mts) turns them on and off. It checks your Firebase sign-in, and only accepts addresses of browsers' own push services.
- [`remind`](../netlify/functions/remind.mts) runs every hour, and sends what is due where it is the chosen hour.
- When a book changes, the app sends the new list a few seconds later.

There is nothing to set up. The keys that sign the pushes are made on first use and kept in Netlify Blobs. Deleting the `reminder-settings` store makes new
ones, and then everyone has to turn reminders on again.

## In the Android app

The phone schedules its own, so they need no server and arrive without a connection. The next 200 are planned whenever a book changes, and again each day
the app is opened. Timing is approximate, which saves battery and needs no special permission.
