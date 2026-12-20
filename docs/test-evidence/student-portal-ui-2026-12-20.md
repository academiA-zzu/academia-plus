# Student portal UI upgrade (2026-12-20)

A visual and usability pass over the student workspace. Data reads, attendance
math, leave rules, role checks, offline handling, map logic and every existing
form/action are unchanged. The upgrade is presentational plus one small i18n
fix (dashboard greeting now runs through `t()`).

## What changed

| Area | Details | Files |
|---|---|---|
| Dashboard hero | New branded navy-to-blue hero panel with blueprint grid, topographic contour SVG, subtle animated aurora (disabled for reduced motion), oversized `A+` watermark, status pills (`Student portal`, attendance state, unread count), greeting, date/week/time line and four quick actions: Mark attendance, Ask EMA, Campus map, Leave & documents | `app/student/page.tsx`, `components/student-ui.tsx`, `app/globals.css` |
| Needs your attention | New card driven only by the student's own rows (below-75% attendance, expiring documents, unread alerts, pending leave) with tone-coloured icon tiles, hover lift and a green “You're all caught up.” state when nothing is waiting | `app/student/page.tsx` |
| Stat tiles | Four linked summary tiles with icon chips and hover accent line; existing values and labels preserved | `app/student/page.tsx` |
| Identity & contact | Passport/visa/phone tiles restyled with icon labels, tabular numbers and the existing X1 permit reminder | `app/student/page.tsx` |
| Module directory | Grouped Study / Records / Support directory with section rules, colour-coded module icons, EMA mark, arrow hover affordance and full keyboard focus styles | `app/student/page.tsx` |
| Shared cards | `Card` gains an optional leading icon slot; cards use soft elevation and hover shadow. `EmptyState` gets a larger blue-tinted icon tile | `components/ui.tsx` |
| Info disclosures | `InfoCard` now uses the shared accent bar, rounded surface and focus-aware info button; popover restyled | `components/InfoCard.tsx` |
| Student shell | Sidebar gradient surface, active nav pill with blue left indicator, reworked university and account cards; page header gets a short gradient accent rule; footer is a rounded surface with the `A+` mark; mobile nav pills show module icons; optional `hero` and `headerActions` slots added | `components/StudentShell.tsx` |
| Shared artwork | New `HeroArt` and `CheckMark` server-safe helpers, all decorative SVG marked `aria-hidden` | `components/student-ui.tsx` |
| Design tokens | Shared `.student-hero`, `.hero-grid-lines`, `.hero-aurora` (with `prefers-reduced-motion: reduce` disable) and `:focus-visible` outline for links, buttons and summaries in `.app-main` | `app/globals.css` |
| i18n | Added 8 dictionary keys with zh/bn/ar/fr translations for the new dashboard labels; dashboard greeting is now translated via `t(greeting)` | `lib/i18n.ts`, `app/student/page.tsx` |

## Verification

Production build tested from the scratch copy with the real `.env.local`:

```bash
./node_modules/.bin/tsc --noEmit                 # clean
./node_modules/.bin/vitest run                   # 11 files, 113 tests passed
node scripts/check-i18n.mjs                      # 644 keys, 468 phrases, 0 missing
./node_modules/.bin/next build                   # success
```

### Browser checks

- **Screenshots (before/after):** captured every student route at 1440×1050
  before and after the change (`/student`, attendance, routine, results,
  course-plan, profile, leave, notices, quiz, EMA, notifications, activities,
  messages), plus mobile 390×844 for the first six and full-page dashboard
  captures after the change.
- **Desktop layout:** every student page reports `scrollWidth` equal to the
  viewport (1440) with no horizontal overflow; 0 page errors.
- **Dashboard content:** greeting, status pills, quick actions, attention items,
  next-class countdown, attendance ring and advice, identity tiles, stat tiles,
  today schedule, latest notices and grouped module directory all render for the
  test student (Kenza).
- **Attendance advice:** computed font size `14px` on the dashboard at 390 px,
  sitting below the ring, matching the Akib finding #5 expectation.
- **Arabic RTL (1440):** `dir="rtl"`, dashboard `scrollWidth` 1440, translated
  greeting `مساء الخير, Kenza`, sidebar mirrored, hero and cards fit the viewport;
  attendance, profile and course-plan also have no horizontal overflow.
- **`scripts/check-mobile.mjs en`:** 15/15 (all 14 student pages at 390 px plus
  support-mark tuck).
- **`scripts/check-mobile.mjs ar`:** 15/15 RTL (all 14 student pages at 390 px
  plus support-mark tuck).
- **`06-srs/sweep-routes.mjs`:** student 16 routes, faculty 12 routes and admin
  9 routes all clean (no HTTP errors, error boundaries, overflow, page errors or
  unexpected redirects); cross-role checks show a student cannot open faculty
  pages and another faculty member sees no Kenza identity data.
- **`06-srs/bug-sweep.mjs`:** no document overflow at 390 px; profile permit
  label present and no visible text clipped (the only flagged element is the
  expected 1 px `sr-only` “Contact and support” label); identity scan controls
  unchanged. The
  script's student-to-staff guard check landed on `/faculty` and `/admin` only
  because it reads `page.url()` 1.5 s after navigation, before the slow
  Supabase-backed server redirect finishes; a 5 s follow-up check lands on
  `/student` with the dashboard heading, and `sweep-routes.mjs` confirms the
  same guard.
- **`06-srs/check-akib-fixes.mjs`:** profile fields translated in en/zh/ar,
  long name not clipped, file inputs keep document-specific accessible names,
  leave page links to `/student/profile`, attendance advice is 14 px and sits
  below the ring on mobile, and no unmasked document numbers appear on the
  dashboard.

### Not exercised in this pass

- The live Vercel domain is unreachable from this agent network; NK should
  review the deployed student portal at `https://academia-plus-pi.vercel.app`.
- The `messages` and `activities` pages still contain pre-existing hardcoded
  English strings (unchanged in this pass); the visual shell/cards apply to
  them, but full translation of those two pages was out of scope.

## Files changed

- `app/globals.css`
- `app/student/page.tsx`
- `components/InfoCard.tsx`
- `components/StudentShell.tsx`
- `components/student-ui.tsx` (new)
- `components/ui.tsx`
- `lib/i18n.ts`
- `docs/test-evidence/student-portal-ui-2026-12-20.md` / `.json`
