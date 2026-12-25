# Campus map cleanup (2026-12-25)

Follow-up to `campus-map-ui-2026-12-20.md`. Removes the map-source and
location-opt-in copy quoted by the user, drops the unplaced Middle Building
entry and its room labels, and makes the map page simpler to scan. Routing,
geolocation, filters and permissions are unchanged.

## What changed

| Area | Details | Files |
|---|---|---|
| Map header | Kept the university plaque; removed the `You — not stored` chip so the header is not crowded | `app/student/map/CampusMap.tsx` |
| Map canvas | Taller map stage (600 px desktop, 430 px mobile) for easier reading; category legend added directly under the map instead of a privacy chip in the header | `app/student/map/CampusMap.tsx` |
| Location copy | Removed the three `Location is opt-in. It is read once and never stored.` notices and the `Tap the map to place yourself. Nothing is uploaded.` wording, replaced by the short prompt `Tap the map to place your location.`; removed the `Shown only on this device` suffix, and the blue dot popup now reads `Your location` instead of `You — not stored` | `app/student/map/CampusMap.tsx`, `lib/i18n.ts` |
| Unplaced places | Removed `Not placed yet`, `Set its position`, `Tap the map now…`, `Check on OpenStreetMap` and the `Copy confirmed positions` controls; removed the unplaced `Middle Building` entry (`Middle Building 2313`, `Middle Building 3405`, `Lab 2313`) from the bundled directory | `app/student/map/CampusMap.tsx`, `lib/zzu-campus.ts` |
| Source paragraph | Removed the `Building positions come from OpenStreetMap…` info strip from the map page; tile attribution (`Leaflet | © OpenStreetMap contributors`) and the saved-map OpenStreetMap credit remain | `app/student/map/page.tsx` |
| Status banner | The status banner renders only when there is a message to show, so the action bar has no empty grey box on first load | `app/student/map/CampusMap.tsx` |
| List rows | Removed the confirmed-coordinate line and the pending-confirmation block from the campus places list | `app/student/map/CampusMap.tsx` |
| i18n | Added `Tap the map to place your location.`, `Location found (±{n} m).` and `Location placed. Choose a destination from the list.` with zh/bn/ar/fr translations; dictionary now 648 keys, 0 missing | `lib/i18n.ts` |

## Verification

Run from the scratch copy (`/private/var/folders/ps/nfcc_2mx1bz4c47fv9n93b140000gn/T/opencode/academia-run`)
against the local production server on port 3111:

- `./node_modules/.bin/tsc --noEmit` — clean
- `node scripts/check-i18n.mjs` — 648 keys, 458 phrases, 0 missing
- `CI=1 ./node_modules/.bin/vitest run` — 11 files, 113 tests passed
- `next build` — success
- `scripts/check-mobile.mjs en` — 15/15
- `scripts/check-mobile.mjs ar` — 15/15 RTL

### Browser checks (real Chrome)

- **Desktop 1440×1000:** no horizontal overflow (`scrollWidth` 1440); map
  canvas 710×600; removed strings absent (`Building positions come from
  OpenStreetMap`, `Location is opt-in`, `You — not stored`, `Not placed yet`,
  `Set its position`, `Middle Building`, `Tap the map to place yourself`,
  `Shown only on this device`); category legend (Teaching, Dining, Sports,
  Landmarks, Services) visible; 0 page errors.
- **Place me flow:** `Place me on the map` shows `Tap the map to place your
  location.`; clicking open map area places the blue pin, shows `Location
  placed. Choose a destination from the list.` and coordinates; picking a
  place enables both `Walking` and `E-bike`.
- **Filters and search:** `Dining` filter works; a no-match query shows `No
  place matches that search.`; clearing restores the list.
- **Mobile English 390×844:** `scrollWidth` 390, map 356×430, 0 errors.
- **Mobile Arabic 390×844:** `dir="rtl"`, `lang="ar"`, `scrollWidth` 390,
  heading `خريطة الحرم الجامعي`, Arabic interface visible, 0 errors.
- **Reduced motion:** map animation `none`.
- Screenshots: `/tmp/nk-map-v1/desktop.png`, `desktop-destination.png`,
  `mobile-en.png`, `mobile-ar.png`.

### Not exercised in this pass

- Live OSRM walking/e-bike route fetching was not called here; its existing
  logic and messages are unchanged.
- Browser geolocation permission prompt was not granted; the hand-placement
  flow was exercised instead.
- Live Vercel domain is unreachable from this agent network; NK should review
  the deployed map page.

## Files changed

- `app/student/map/CampusMap.tsx`
- `app/student/map/page.tsx`
- `lib/zzu-campus.ts`
- `lib/i18n.ts`
- `docs/test-evidence/campus-map-cleanup-2026-12-25.md`
