# Setup and releasing

## Run it

Node 22.18 or later.

```bash
npm install
cp .env.example .env   # fill in your Firebase web app settings
npm run dev
```

Reminders need the Netlify functions, so they only work on the deployed site.

## Check it

```bash
npm test             # rules and reminders
npm run test:rules   # Firestore rules, in a local emulator (needs Java and the Firebase CLI)
npm run lint
npm run build
```

To try the app with made-up accounts, run `firebase emulators:start --project demo-next-chapter` and start the app with `NEXT_PUBLIC_EMULATOR=1` and `NEXT_PUBLIC_FIREBASE_PROJECT_ID=demo-next-chapter`.

## Put it online

Pushing to `main` deploys to Netlify. Before that:

1. Raise `version` in `package.json` and `src/lib/siteConfig.ts`.
2. If an icon changed, raise the number in `CACHE` in `public/sw.js`, or people keep the old one.
3. If `firestore.rules` changed, publish it with `firebase deploy --only firestore:rules`.

## Turn on email sign-in

1. In Firebase, open **Authentication > Sign-in method** and enable **Email/Password**.
2. Set `emailSignIn` to `true` in `src/lib/siteConfig.ts` and push.

## Brand files

`python brand/source/build.py` makes the logos, banners, web icons and brand book again.
