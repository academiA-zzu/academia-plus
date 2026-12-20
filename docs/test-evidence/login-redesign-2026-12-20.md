# Login and welcome redesign — 2026-12-20

## Scope
Advanced visual design for the first two pages of the sign-in journey, without changing any auth rule, role model, RLS policy, or route contract:

1. Welcome screen (`/`, `components/SplashHero.tsx`, `components/SplashWordmark.tsx`)
2. University / role / credential sign-in screen (`/signin`, `components/SignInFlow.tsx`, `components/AuthSteps.tsx`)

## Design changes
### Welcome screen
- Deep navy stage with drifting aurora blobs, blueprint grid, light beam sweep, orbit rings with glowing nodes, and slow contour drift.
- Letter-by-letter `AcademiA+` roll-in; gradient `+`; breathing halo; animated hint dot.
- Glass floating role chips (`Student`, `Faculty`, `Administrator`, `Campus map`) framing the wordmark on wide screens.
- Brand mark stays `A+` left-to-right in every locale (`dir="ltr"`).
- Mobile hint stays on one line (reduced tracking/padding below `sm`).

### Sign-in screen
- Left university panel: navy gradient with aurora, contour lines, glass university rows, larger wordmarks, active check badge and hover lift.
- Right panel: soft gradient canvas with dot grid and blurred glows; university crest watermark behind the card.
- University identity header: gradient band with grid texture, sheen sweep, wordmark badge and `Change` pill.
- `AuthSteps` rail: completed steps show a check, active step has ring and gradient fill.
- Role step: icon tiles per role with distinct accents and animated arrow pills.
- Credential step: role icon header, polished inputs (logical `ps`/`pe`), logical end-positioned Show/Hide button, gradient submit with sheen and `rtl-flip` arrow.
- Mobile: extra top padding keeps the language switcher clear of the card; compact header wordmark; `Welcome to` kicker hidden below `sm`.

## Accessibility and RTL
- All decorative layers are `aria-hidden` and `pointer-events-none`.
- Logical properties (`start`/`end`, `ps`/`pe`) and `rtl-flip` arrows for Arabic.
- `prefers-reduced-motion: reduce` disables every new animation; hint and subtitle remain at `opacity: 1`.

## Verification (local production build, live Supabase)
- `tsc --noEmit`: clean
- Vitest: 11 files / 113 tests passed
- i18n check: 644 keys, 470 phrases, 0 missing
- `next build`: success
- `scripts/check-mobile.mjs en`: 15/15 passed
- `scripts/check-mobile.mjs ar`: 15/15 passed
- Custom browser checks:
  - 1440 px and 390 px: `scrollWidth` equals viewport width on `/` and `/signin` (no horizontal overflow)
  - Arabic RTL: `dir="rtl"`, no overflow; brand mark stays `A+`
  - Reduced motion: splash/aurora/beam/orbit/hint animations all `none`; hint/subtitle visible
  - Normal motion: `splash-float`, `splash-roll`, `splash-aurora-a`, `splash-beam`, `splash-orbit-spin`, `splash-chip-float`, `splash-halo`, `splash-hint-dot` active
  - Welcome click navigates to `/signin?from=welcome`; student sign-in through new markup succeeds
  - 0 page errors

## Welcome follow-up (same day)
- Removed the top-left square `A+` mark (kept a bold `AcademiA+` brand with a slim cyan accent bar).
- Removed the “Tap anywhere to continue” pill; clicking or pressing Enter/Space anywhere still opens `/signin?from=welcome`.
- Replaced the single `Campus map` chip with `Student campus map` and added five more: `Attendance`, `Class routine`, `Notices`, `EMA support`, `Leave & documents`.
- Chips now sit on deep-navy glass cards with pure white `font-weight: 700` labels and colour-coded icons.
- Each chip drifts on its own path and timing (verified bounding boxes change over 1.7 s across all six chips).
- Added a central breathing aurora, reverse-spinning dotted orbit ring, third orbit node and slow rising particles; all disabled under `prefers-reduced-motion`.
- New i18n key `Student campus map` added with zh / bn / ar / fr translations (645 keys, 0 missing).
- Final checks: `tsc --noEmit` clean, `next build` success, 1440 px and 390 px no horizontal overflow, Arabic RTL labels render, brand subtitle single-line on desktop, 0 page errors.
