# Baton Club for iPhone

The Baton Club app, rebuilt in React Native with [Expo](https://expo.dev) (SDK 58).
It talks to the same backend as the website (`https://baton-club.netlify.app/api`),
so a group, its logs and photos are the same in the app and on the web.

## What's shared with the website

- `src/lib/logic.js` is a copy of `../public/logic.js`, the rule engine. After changing the
  website's copy, run `npm run sync-logic`.
- Identity works the same way: each phone keeps `{ memberId, token }` per group. A personal link
  from the website (`…/g/<id>#me=<member>.<token>`) signs the app in as you: paste it under
  "Join with a link" or "Already in this group?".

## Run it on your phone

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with the iPhone camera; it opens in the free **Expo Go** app.

## Layout

- `src/app/` screens (Expo Router): `index` (back to your last group), `start` (new group),
  `g/[gid]` (Today, Standings, Group tabs, or the join screen), `editor` (challenge settings).
- `src/screens/` the parts of each tab. `src/ui/kit.tsx` the shared look (glass tiles, chips,
  pills, sheets, toasts). `src/lib/theme.ts` colours and fonts (Archivo wide + Inter, OFL).

## App Store

Builds and submission go through EAS (`eas.json`):

```bash
npx eas-cli@latest build --platform ios --profile production
npx eas-cli@latest submit --platform ios
```

This needs an Apple Developer account and an Expo account. The bundle id in `app.json` is
`club.baton.app`; change it before the first build if you want another one.
