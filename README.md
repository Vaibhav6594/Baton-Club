# Baton Club

A shared board for challenges among friends. One month it can be push-ups, the next month cooking, the month after a new hobby. Someone sets a challenge, everyone logs from their own phone, and the whole group sees it straight away. When it ends, the baton passes and someone sets the next one.

Live at https://baton-club.netlify.app

<p>
  <img src="docs/today.png" width="260" alt="Today tab: log your count and see the week">
  <img src="docs/standings.png" width="260" alt="Standings: who buys dinner, and the pot">
  <img src="docs/new-challenge.png" width="260" alt="Setting up a new challenge">
</p>

## What it does

- **Six kinds of challenge**: a daily count that can grow each day, did-it-or-not check-ins with photos, best entry wins, a score (highest or lowest wins), one shared group goal, and a bingo board.
- **Stakes**: bragging rights, last place buys dinner, a pot everyone pays into, or a fee for each missed day.
- **Rest days**, daily, weekly or monthly rhythm, and a choice of who picks the next challenge (anyone, the winner, or a random friend).
- **No accounts**. A group has an invite link. Each person gets a personal link that signs them in on another phone, and can replace it if it leaks.
- Whoever made the group can remove someone and close the group to new people.

## How it is built

Plain JavaScript, no framework and no build step.

| Path | What it is |
| --- | --- |
| `public/` | The page: `app.js` (screens), `logic.js` (the rules, shared with the server), `style.css` |
| `netlify/functions/handler.mjs` | The whole API, with the storage passed in so it can run anywhere |
| `netlify/functions/api.mjs` | Wires the API to Netlify Blobs and sets the rate limit |
| `test/` | A local server with in-memory storage, and the tests |

Data lives in one Netlify Blobs store: a record per group, a record per member, and the photos. Personal link codes are stored only as hashes.

## Run it on your computer

You need Node.js 22 or later.

```sh
npm install
npm start          # http://localhost:8787, data is kept in memory only
npm test           # in a second terminal, while the server runs
```

To run the tests against a deployed site instead, set `BASE`, for example `BASE=https://your-site.netlify.app npm test`. This creates a few test groups there.

## Put it on Netlify

1. Create a new Netlify project from this repository. `netlify.toml` already sets the publish folder (`public`) and the functions folder.
2. Deploy. Netlify Blobs needs no setup and no environment variables.

## Safety notes

The link is the key: anyone with a group's invite link can see the group and join until it is closed. The API caps how many groups and photos one address can create per hour, checks every change against the member's personal code, and the pages send a Content-Security-Policy and refuse to be framed by other sites.

## Licence

MIT, see [LICENSE](LICENSE).

## iPhone app

A React Native (Expo) version of the app lives in [`mobile/`](mobile/). It uses the same backend, so groups are shared between the website and the app.
