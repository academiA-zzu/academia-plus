# Campus map UI refresh (2026-12-20)

A visual and interaction pass over the student Campus map page. Coordinates,
Leaflet marker/label logic, location privacy rules, OSRM routing, permissions
and data sources are unchanged. No new translation keys were added: every
visible label reuses existing `lib/i18n.ts` entries, and decorative watermark
artwork is marked `aria-hidden`.

## What changed

| Area | Details | Files |
|---|---|---|
| Map plaque | Dark navy-to-blue gradient header inside the map card with a pin icon, university name, small `Campus map` eyebrow, `You — not stored` legend, topographic contour SVG, blueprint grid and a faint oversized `A+` brand watermark | `app/student/map/CampusMap.tsx`, `app/globals.css` |
| Map watermark | Faint circular campus seal (compass rose + circular `ACADEMIA+` lettering) over the tiles at 0.13 opacity, `pointer-events: none`, `aria-hidden`, multiply blend | `app/student/map/CampusMap.tsx`, `app/globals.css` |
| Leaflet chrome | Zoom control restyled as a rounded white surface with focus/hover states; attribution and scale bar restyled; map canvas given a soft blue backdrop | `app/globals.css` |
| Action bar | Location, hand-place, recentre and coordinate-copy actions use shared button styles with icons; the status message is now a tinted `role="status" aria-live="polite"` banner with a tone dot (pulse disabled for reduced motion) | `app/student/map/CampusMap.tsx` |
| Directions card | Card styling matches the app system: accent heading bar, route icon, dashed empty prompt, tinted destination box, pill clear-route action, icon mode buttons, route summary tile and bike-path note | `app/student/map/CampusMap.tsx` |
| Campus places card | Accent heading bar with count pill, search input with icon and accessible label, pill filter chips with category dots, softer list rows with hover/active states, pill `Go` buttons, styled no-match and pending-confirmation blocks, confirmed-copy button | `app/student/map/CampusMap.tsx` |
| Info note and saved map | Source note shown as an info strip; the offline saved map disclosure is now a rounded card with map icon, rotating chevron, framed image and unchanged copy | `app/student/map/page.tsx` |
| Sticky map | On screens at least 1280 px wide and 900 px tall, the map column sticks at 68 px while the reader scrolls the long directory; shorter screens scroll normally | `app/globals.css` |

## Verification

Production build tested from the scratch copy with the real `.env.local`:

```bash
./node_modules/.bin/tsc --noEmit                 # clean
CI=1 ./node_modules/.bin/vitest run              # 11 files, 113 tests passed
node scripts/check-i18n.mjs                      # 636 keys, 463 phrases, 0 missing
next build                                       # success (Next.js 15.5.29)
```

### Browser checks on the map page

Verified with a real Chrome session against `http://localhost:3111`:

- **Desktop (1440×1150):** sticky map column reports `position: sticky` and
  stays at `top: 68px` after scrolling 700 px; no horizontal overflow
  (`scrollWidth` 1440).
- **Watermark:** 112×112 px seal, opacity `0.13`, colour `rgb(11, 59, 143)`,
  `pointer-events: none`, decorative text hidden from assistive tech.
- **Map clicks through the watermark:** choosing `Place me on the map`, then
  clicking the map itself places the pin, shows the existing status text and
  coordinates, and restores the button label.
- **Destination:** picking the first `Go` row highlights it, shows the
  `Clear route` pill, updates the destination box, and enables both `Walking`
  and `E-bike`.
- **Filters and search:** `Dining` becomes active; a no-match query shows
  `No place matches that search.`; clearing restores the list.
- **Saved offline map:** details opens, contains the image, and shows the
  existing summary text.
- **Page errors:** 0.

### Mobile and RTL

- **English 390×844:** `scrollWidth` 390, map card 358 px wide, watermark
  visible inside viewport, plaque text reads Zhengzhou University / Campus map /
  You — not stored.
- **Arabic RTL 390×844:** `dir="rtl"`, `scrollWidth` 390, map card 358 px wide,
  heading `خريطة الحرم الجامعي`, legend shown; the Leaflet wrapper keeps
  `dir="ltr"` so map tiles and controls render correctly.
- **`scripts/check-mobile.mjs en`:** 15/15 (all 14 student pages including
  `/student/map`, plus support-mark tuck).
- **`scripts/check-mobile.mjs ar`:** 15/15 RTL (all 14 student pages including
  `/student/map`, plus support-mark tuck).
- As in the previous evidence file, the scratch copy was run with the same
  checks and its navigation wait changed from `networkidle` to `load` because
  Supabase-backed server actions keep `networkidle` pending.

### Not exercised in this pass

- Live OSRM walking/e-bike route fetching was not called here; its existing
  logic and messages are untouched.
- The browser geolocation permission prompt was not granted; the hand-placement
  flow was exercised instead.
- The live Vercel domain is unreachable from this agent network; the deployed
  map page should be reviewed live by NK.

## Files changed

- `app/student/map/CampusMap.tsx`
- `app/student/map/page.tsx`
- `app/globals.css`
- `docs/test-evidence/campus-map-ui-2026-12-20.md` / `.json`
