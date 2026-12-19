# Follow-up UI/UX pass — offline console and top-bar cleanup (2026-12-20)

Second polish pass after the app-wide UI refresh (`7177d6d`). It contains two
changes and no route, permission, server action, query or business-rule change.

## 1. Connection-lost screen

`components/SessionGuard.tsx` and `app/globals.css`

The offline overlay now shows a small decorative "hacking terminal" scene to go
with the existing message:

- a floating 🛰️ satellite mascot (`offline-float`);
- a compact terminal window (aria-hidden, purely decorative) with a scanning
  highlight line (`offline-scan`), a flickering `[ 🔒 0x00 ]` status line
  (`offline-flicker`), an animated progress bar (`offline-progress-bar`) and a
  blinking cursor (`offline-blink`);
- a radial glow/blueprint-grid backdrop for the overlay.

The real message (`Connection lost`, security explanation and Bangla line) and
the reconnect behaviour are unchanged. All new motion is disabled under
`prefers-reduced-motion: reduce`, and the scan line is hidden.

## 2. Top bar cleanup

`components/StudentShell.tsx`, `components/StaffShell.tsx`,
`components/MobileMenu.tsx`, `components/ShellSkeleton.tsx`

The right side of the desktop utility bar and the mobile header now shows only
the China date/time clock:

- Removed the user name, unread badge, language switcher and the divider from
  the right side of the top bar in all three role shells.
- The language switcher moved into the sidebar's enrolled/signed-in card and
  into the mobile drawer's account card, so switching language is still
  available on every screen size.
- The unread badge moved into the sidebar account footer (student/faculty/admin)
  and into the mobile drawer footer.
- The account name and `Password` / `Sign out` actions remain in the sidebar
  account footer and the mobile drawer, not in the top bar.
- Loading skeleton (`ShellSkeleton`) now mirrors the narrower top bar and the
  taller sidebar card.

No new translation keys were needed; the existing `Language` key is reused. The
translation audit now counts 463 phrases (up from 462 because `Language` is now
called from the shells).

## Verification (production build on localhost:3111)

| Check | Result |
|---|---|
| `tsc --noEmit` | clean |
| Vitest | 11 files / 113 tests passed |
| `node scripts/check-i18n.mjs` | 636 keys, 463 phrases, 0 missing |
| `next build` | success (Next.js 15.5.29) |
| UI browser check (`06-srs/nk-final-ui-check.mjs`) | all assertions pass, 0 page errors |
| `06-srs/check-offline-logout.mjs` (student) | all true: overlay, security text, sign-in page, protected redirect, fresh sign-in; 0 page errors |
| `06-srs/check-offline-logout-faculty.mjs` | all true; 0 page errors |
| `scripts/check-mobile.mjs en` | 15/15 (14 pages at 390 px + support mark tuck) |
| `scripts/check-mobile.mjs ar` | 15/15 (14 pages at 390 px RTL + support mark tuck) |
| `06-srs/sweep-routes.mjs` | 37 pages (student 16, faculty 12, admin 9), 0 failures; negative access checks still false |
| `06-srs/check-admin-operations.mjs` | 30 admin routes 200 with expected text, safe exports pass, student/faculty admin probes redirect with 403 export, 0 errors |

`check-mobile.mjs` was run from the scratch build with the same checks and only
its navigation wait changed from `networkidle` to `load`, because Supabase
server actions keep `networkidle` pending past the script's timeout (same
reason as the previous evidence file).

### Final UI browser assertions

- **Desktop top bar (1440 px, all three roles):** right-side text is only the
  clock (`Sun 20 Dec·01:17 CST` etc.), matches the clock shape, has 0
  interactive elements, no user name, no password word and no language button.
  Sidebar still has the language switcher, user name and Password link.
- **Mobile header (390 px, all three roles):** one logo link and one menu
  trigger, no language button, no user name, no password word, scrollWidth 390.
- **Mobile drawer:** opens with focus on Close, body scroll locked, has
  Language row (switcher button), Password link and Sign out button; Tab wraps
  last→first, Shift+Tab wraps first→last, Escape closes and returns focus to
  the trigger.
- **Arabic RTL drawer:** `dir="rtl"`, drawer opens at the left edge (x=0),
  336 × 844, same features and keyboard behaviour.
- **Offline console:** overlay is an `alertdialog` with the expected text,
  🛰️ mascot and four decorative animations; fits at 1440×950 and 390×844 with
  no overflow; reduced-motion turns animations off and hides the scan line;
  reconnect lands on `/signin` with the session-ended explanation.
- The two admin-operation heuristic flags (`/admin/register`,
  `/admin/people/new-admin`) remain the same known email-input false positives
  from the earlier evidence.

## Files in this pass

- `app/globals.css`
- `components/SessionGuard.tsx`
- `components/StudentShell.tsx`
- `components/StaffShell.tsx`
- `components/MobileMenu.tsx`
- `components/ShellSkeleton.tsx`
- `docs/test-evidence/ui-ux-followup-2026-12-20.md` / `.json`

## Still for NK on live

The agent cannot reach the live Vercel domain. After deployment, open the site
on desktop and mobile, confirm the right side of the top bar shows only the
clock, try the language switcher inside the sidebar/drawer, and pull the network
on a signed-in page to see the new connection-lost animation. The remaining
live post-migration admin checks are listed in
`admin-operations-2026-12-19.md`.
