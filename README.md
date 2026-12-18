# Field Visits

An offline-first app for a field agent who visits small shops all day, often with no signal.
Built with Expo (React Native) and TypeScript.

- **Today** screen: today's visits, each marked *Synced*, *Not synced yet* or *Waiting to retry*.
- **Log a visit** screen: shop name, outcome, note, and an optional shop-front photo.
- Visits are saved on the phone first, so they survive a restart and a dropped network.
- Sync goes to a fake in-app server. Failures are retried with backoff.

## Screenshots

| Today | Log a visit |
| --- | --- |
| <img src="screenshots/today.png" width="260"> | <img src="screenshots/log-visit.png" width="260"> |

## Run it

```bash
npm install
npm start          # scan the QR code with Expo Go on your phone
npm test           # sync, retry and storage tests
npm run typecheck
```

Use a recent Expo Go (SDK 58). To try it without signal, flip **Simulate no signal** on the Today
screen, log a few visits, then switch it off and watch them sync. Closing and reopening the app
keeps everything.

## How it works

| File | Job |
| --- | --- |
| `src/core/repo.ts` | Saves visits in AsyncStorage. Writes go through a queue and re-read storage, so a sync finishing can never overwrite a visit saved at the same moment. |
| `src/core/sync.ts` | Sends pending visits one by one. A failure keeps the visit pending and schedules the next try (5s, 10s, 20s … capped at 5 min). Overlapping runs share one run. |
| `src/core/fakeApi.ts` | Stand-in server. It fails while offline and de-duplicates by visit id. |
| `src/lib/useVisits.ts` | Connects it to the UI. Syncs on start, when signal returns, on a 5s timer (for retries that are due), after each save, and on "Sync now". |
| `src/lib/photo.ts` | Takes the photo and copies it from the cache folder (which the OS may clear) into the app's document folder. |

Key decision: every visit gets an id on the phone, and the server treats a repeat of the same id as
one visit. A request can succeed while the response is lost, so retrying must be safe.

## Tests

`__tests__/core.test.ts` covers: visits surviving a restart, corrupt storage, failed sync staying
pending with backoff, retry after backoff, "Sync now" ignoring backoff, no double send when syncs
overlap, a visit saved during a sync not being lost, photo path persisting, and server de-duplication.

## Where I stopped

Core and both stretches (photo and tests) are done. I skipped the screen recording.
I tested it on a real iPhone with Expo Go: logging visits, switching to "no signal", and watching them sync after it came back.

## What I'd change next

The sync sends one visit per request and uploads nothing for the photo, since the fake server only
receives the visit text. With more time I'd upload photos separately (so a big photo never blocks a
small visit), move storage from one JSON blob to SQLite once the list grows, and add a "failed for
good" state for visits the server rejects, so they don't retry forever.
