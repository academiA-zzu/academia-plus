# App-wide UI/UX refresh — 2026-12-20

A design and interaction pass over the student, faculty and administrator
workspaces. No route, permission, server action, database query or business rule
was changed. Every new visible string is in `lib/i18n.ts` with zh/bn/ar/fr
translations.

## What changed

| Area | Files |
|---|---|
| Design tokens, canvas backdrop, selection, focus-visible rings, skeleton shimmer, reduced-motion safety, table row hover, sign-in panel backdrop | `app/globals.css` |
| Shared primitives: `Card`, `Badge` dot, `EmptyState` icon, `Stat` accent strip/hover, `DataRow`, fields/buttons (rounded-xl, focus rings, disabled and touch states) | `components/ui.tsx` |
| Student shell: refined 264 px light rail, brand mark, grouped nav with active marker, account footer card, sticky desktop utility bar, skip-to-content link, `id="main-content"`, refined footer | `components/StudentShell.tsx` |
| Faculty/admin shell: same language and rail, area badge, role-specific unread destination, mobile masthead | `components/StaffShell.tsx` |
| Mobile navigation drawer: full-height, portalled to `<body>`, grouped links, account block, feedback/password/sign-out actions, Escape/resize close, focus trap, focus return, RTL-aware side | `components/MobileMenu.tsx` |
| Student Today: hero countdown and quick-action cards use the shared elevation/hover language | `components/NextClassCountdown.tsx`, `app/student/page.tsx` |
| Sign-in and splash: softer right panel, elevated step cards, refined role tiles, inputs, buttons and stepper; tap hint translated | `components/SignInFlow.tsx`, `components/AuthSteps.tsx`, `components/SplashHero.tsx` |
| Support widget: smaller mobile FAB, refined panel header, existing scroll tuck preserved | `components/ContactWidget.tsx` |
| Loading: branded root loader, shared shell skeleton, route-level loaders for all three workspaces | `app/loading.tsx`, `components/ShellSkeleton.tsx`, `app/student/loading.tsx`, `app/faculty/loading.tsx`, `app/admin/loading.tsx` |
| Error and 404: branded cards, translated copy, retry/home actions, reference digest on errors | `app/error.tsx`, `app/not-found.tsx` |
| Other surfaces: maintenance page, password shell backdrop, viewport `themeColor` `#0b4a8f` | `app/maintenance/page.tsx`, `components/DashboardShell.tsx`, `app/layout.tsx` |
| Translations added for new strings (plus admin role description wording now says support, not documents) | `lib/i18n.ts` |

## Local verification (production build)

Commands run on a scratch copy synced from `AcademiA+/` with the real
`.env.local`:

```bash
./node_modules/.bin/tsc --noEmit                 # clean
CI=1 ./node_modules/.bin/vitest run              # 11 files, 113 tests passed
node scripts/check-i18n.mjs                      # 636 keys, 462 phrases, 0 missing
next build                                       # success (Next.js 15.5.29)
BASE=http://localhost:3111 node 06-srs/sweep-routes.mjs
BASE=http://localhost:3111 node 06-srs/check-admin-operations.mjs
BASE=http://localhost:3111 node 06-srs/check-offline-logout.mjs
BASE=http://localhost:3111 node 06-srs/check-offline-logout-faculty.mjs
BASE=http://localhost:3111 node 06-srs/check-akib-fixes.mjs
```

Detailed results are in `ui-ux-refresh-2026-12-20.json`.

### Route sweep

`sweep-routes.mjs` signed in as all three roles and opened **37 pages**
(student 16, faculty 12, admin 9). Every page returned its expected route with
zero page errors, zero console errors, zero error boundaries, zero horizontal
overflow and zero unexpected redirects. Negative access checks still hold: the
second faculty member does not see Kenza on progress, her passport number or the
passport form; a student opening the faculty identity URL is returned to
`/student` with no faculty editor.

### Admin operations regression

`check-admin-operations.mjs` passed on the refreshed UI:

- 30 admin routes HTTP 200, expected text present, no crash, 0 phone/identity
  inputs.
- The script's two email-input heuristics (`/admin/register`,
  `/admin/people/new-admin`) were rechecked directly: both have the admin shell
  links, the correct registration headings, no sign-in heading, no password
  input, one legitimate email input, no phone/file inputs.
- Student and faculty probes on all nine `/admin/*` routes were redirected to
  their own dashboards with no admin content leaked; CSV export returned 403.
- All six CSV datasets returned the expected safe headers with no forbidden
  columns; unknown dataset 400, invalid audit filter 400, valid UUID 200,
  unauthenticated 401.
- Account 360 still shows force sign-out and forced password reset and has no
  passport/visa wording and no telephone input.
- Zero browser page errors.

### Offline logout

Both `check-offline-logout.mjs` (student `akib@zzu.edu.cn`) and
`check-offline-logout-faculty.mjs` (`teacher2@zzu.edu.cn`) passed: overlay shown
with the security message, reconnect returns to `/signin`, the protected URL
redirects again, and a fresh sign-in works. Zero page errors.

### Mobile and RTL

`check-mobile.mjs` was run against the production build for English and Arabic.
The strict `networkidle` wait timed out while Supabase-backed prefetch/server
actions were still in flight, so the same checks were run with the navigation
wait switched to `load` (no check logic changed):

- English: **15/15** — all 14 student pages at 390 px, no horizontal overflow,
  support mark tucks away on scroll and returns.
- Arabic (RTL): **15/15** — all 14 pages at 390 px with `dir="rtl"`, no
  overflow, support mark tucks away.

`check-akib-fixes.mjs` also passes: profile fields render at 390 px in en/zh/ar
with no name clipping; the leave page keeps the profile link above downloads;
Today advice is 14 px, sits below the ring, and no complete identity numbers
appear on the page.

### Mobile drawer behaviour

Focused browser check on a 390 × 844 viewport:

- Opening the drawer moves focus to the Close button inside the dialog;
  Tab cycles through drawer links only and wraps from the last control back to
  the first.
- Escape closes it and returns focus to the menu trigger.
- In Arabic the drawer is 336 px wide, anchored to the left edge, body scroll is
  locked and the trigger keeps `aria-expanded="true"` while open.
- Zero page errors.

### Not-found page

`/this-page-does-not-exist` returns HTTP 404, shows the translated heading
(`This page does not exist`; Arabic `هذه الصفحة غير موجودة` with `dir="rtl"`),
keeps a home link, and has no horizontal overflow at 1280 px or 390 px.

### Real browser review

Production screenshots were captured and reviewed for welcome, sign-in
(desktop and 390 px), student Today, student Attendance, student mobile drawer
(English and Arabic), faculty Today, admin Overview, People, Exports and the
404 card. All show the same light rail, single blue accent, legible hierarchy
and no broken layout.

## Still for NK to confirm live

- Open the new UI on the live Vercel URL after deployment; the agent's network
  cannot reach `academia-plus-pi.vercel.app`.
- The live post-migration admin checks listed in
  `admin-operations-2026-12-19.md` remain unchanged by this UI pass.
