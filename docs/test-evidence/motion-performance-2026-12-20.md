# Motion layer and page-load performance (2026-12-20)

A motion and latency pass across the signed-in workspace. No table, RLS policy,
role rule, form, route or response shape changed. Reads that were independent
are now requested together, and reminder/document-expiry writes that only
matter on the next visit run after the response. Authentication is still
verified with `auth.getUser()` on every request.

## What changed

| Area | Details | Files |
|---|---|---|
| Route reveal | Every direct child of `.app-main` rises and fades in with a 55 ms stagger. CSS-only, so content is present without JavaScript and settles to `transform: none; opacity: 1` so sticky children are not trapped. | `app/globals.css` |
| Dashboard cascade | Needs-attention cards, stat tiles and module groups use `.motion-stagger` for a short ordered entrance. | `app/student/page.tsx`, `app/globals.css` |
| Hero motion | Light sweep across the navy hero, slowly breathing `A+` watermark, drifting contour lines and the existing aurora drift. | `components/student-ui.tsx`, `app/globals.css` |
| Navigation | Active sidebar marker drops in; icons scale/rotate on hover and keyboard focus; links compress slightly on press. | `components/StudentShell.tsx`, `app/globals.css` |
| Data motion | Attendance ring draws its arc once; progress bars grow from the inline start edge (mirrored for RTL); countdown digits tick and the glow pulses. | `components/AttendanceRing.tsx`, `components/NextClassCountdown.tsx`, `app/student/page.tsx`, `app/student/attendance/page.tsx`, `app/globals.css` |
| Micro-interactions | Shared cards lift 2 px on hover; hero quick actions lift on hover and reset on press; support/info buttons compress on press. | `components/ui.tsx`, `app/student/page.tsx`, `app/globals.css` |
| Mobile drawer | Backdrop fades in; the panel keeps its existing slide-in. | `components/MobileMenu.tsx`, `app/globals.css` |
| Reduced motion | `prefers-reduced-motion: reduce` disables every new animation and transition, removes transforms and keeps all content at full opacity. | `app/globals.css` |
| Middleware | Profile controls and the platform maintenance flag are fetched in parallel after `auth.getUser()` instead of two sequential round trips. | `lib/supabase/middleware.ts` |
| Session profile | The local access-token subject is read to start the profile query at the same time as `auth.getUser()`; the profile is discarded unless the verified user id matches. Removes one Supabase round trip per page. | `lib/auth.ts` |
| Dashboard | Stats, notices, memberships, latest leave, unread count, contact, identity documents and leave-adjusted attendance now load in one wave; schedule and avatar follow in one wave. Reminder upkeep and document-expiry notifications are deferred with `after()` from `next/server`. | `app/student/page.tsx` |
| Attendance | Contact, record, history, leave-adjusted figures and class names load in one wave instead of three. | `app/student/attendance/page.tsx` |
| Routine | Memberships and academic calendar load together; schedule remains dependent on the memberships. | `app/student/routine/page.tsx` |
| Notices | Memberships and notice reads load together; the notice list remains dependent on the memberships. | `app/student/notices/page.tsx` |
| Quiz | Reminder sync runs after the response; memberships and attempts load together. | `app/student/quiz/page.tsx` |
| Messages | Thread headers load alongside the teacher directory; faculty contacts load class codes in the same wave. | `lib/messaging.ts`, `app/student/messages/page.tsx` |

## Measured page loads

Local production build (`next start -p 3111`) against the live Supabase project.
Each route was loaded twice in a fresh Playwright context; the table reports the
median time until the page's `main h1` was visible. This is a navigation/render
measurement, not a Lighthouse score.

| Route | Before | After | Change |
|---|---:|---:|---:|
| `/student` | 10,040 ms | 3,880 ms | −61% |
| `/student/attendance` | 6,971 ms | 3,418 ms | −51% |
| `/student/routine` | 7,569 ms | 3,848 ms | −49% |
| `/student/notices` | 6,817 ms | 3,198 ms | −53% |
| `/student/quiz` | 8,865 ms | 3,833 ms | −57% |
| `/student/profile` | 5,441 ms | 2,902 ms | −47% |
| `/student/course-plan` | 5,137 ms | 3,329 ms | −35% |
| `/student/ema` | 4,747 ms | 3,419 ms | −28% |
| `/student/leave` | 10,607 ms | 3,378 ms | −68% |

Nine full page loads: **66.2 s → 31.2 s** (about 53% less waiting).

Sidebar client-side navigation to the first heading:

| Route | Before | After | Change |
|---|---:|---:|---:|
| Attendance | 5,319 ms | 3,546 ms | −33% |
| Routine | 4,734 ms | 3,658 ms | −23% |
| Notices | 5,759 ms | 3,705 ms | −36% |
| Quiz & exam | 8,765 ms | 4,544 ms | −48% |

Four client navigations: **24.6 s → 15.5 s** (about 37% less waiting).

The absolute times are network-dependent; the reduction comes from fewer
sequential Supabase round trips, which also benefits faculty and admin pages
because the middleware and session-profile changes apply to every signed-in
request.

## Verification

```bash
./node_modules/.bin/tsc --noEmit                 # clean
./node_modules/.bin/vitest run                   # 11 files, 113 tests passed
node scripts/check-i18n.mjs                      # 644 keys, 468 phrases, 0 missing
./node_modules/.bin/next build                   # success
```

### Browser checks

- **Motion computed styles (1440):** route child runs `page-rise` 0.48 s with
  `backwards` fill; hero runs `sheen-sweep`, `watermark-breathe`,
  `contours-drift` and `hero-aurora-drift`; attendance ring runs `ring-draw`;
  progress bar runs `bar-grow`; countdown runs `tick-in`; sidebar marker runs
  `nav-marker-in`; card hover transform is `translateY(-2px)`.
- **Settled layout:** after 1.3 s the first route child is
  `transform: none; opacity: 1`, so the reveal cannot trap sticky content.
  Document `scrollWidth` is 1440 at a 1440 viewport.
- **Reduced motion:** with `prefers-reduced-motion: reduce`, every checked
  animation is `none`, transitions are `0s`, transforms are `none` and content
  stays at `opacity: 1`; the attendance ring and bar are static.
- **Arabic RTL:** `dir="rtl"`, dashboard heading `مساء الخير, Kenza`,
  `scrollWidth` 1440, route animation active and progress bars mirrored.
- **Mobile drawer:** at 390 px the backdrop runs `fade-in` 0.22 s and the panel
  runs `panel-in` 0.42 s; `scrollWidth` is 390. Screenshots:
  `dashboard-1440.png`, `attendance-1440.png`, `dashboard-ar-1440.png`,
  `drawer-390.png` (captured under `/tmp/nk-motion-after/`).
- **`scripts/check-mobile.mjs en`:** 15/15.
- **`scripts/check-mobile.mjs ar`:** 15/15 RTL.
- **`06-srs/sweep-routes.mjs`:** student 16, faculty 12 and admin 9 routes all
  clean; cross-role identity checks unchanged.
- **`06-srs/bug-sweep.mjs`:** no document overflow (`overflow: []`); permit
  label and scan controls unchanged. Its fixed 1.5 s guard check still reads
  `/admin` before the slow server redirect finishes; a follow-up wait confirms
  both `/faculty` and `/admin` land on `/student` in about 2–2.5 s.
- **`06-srs/check-akib-fixes.mjs`:** profile translations en/zh/ar, 14 px
  attendance advice below the ring, no unmasked document numbers.
- **No page errors** in the motion, RTL or mobile-drawer runs; the local server
  log contains no warnings or errors.

## Not exercised in this pass

- The live Vercel domain is unreachable from this agent network; NK should
  review the deployed build at `https://academia-plus-pi.vercel.app`.
- Absolute timings will differ on NK's network; the round-trip reduction is the
  transferable result.
