# Offline logout — 2026-12-19

## Requirement

From the presentation Q&A: when the internet connection is lost, the signed-in
session must end by itself. When the connection returns, the person must sign in
again — the browser must not resume the page that was open before the drop.

## Implementation

| File | Change |
|---|---|
| `components/SessionGuard.tsx` | Client guard mounted by the authenticated shells. On `offline` (or a failed `/api/health` heartbeat while the browser still says "online"), writes the marker cookie `academia_offline_logout=1` and shows a full-screen "Connection lost" overlay. On reconnect it probes `/api/health`, then navigates to `/signin?reason=offline`. |
| `components/StudentShell.tsx`, `components/StaffShell.tsx`, `components/DashboardShell.tsx` | Mount `SessionGuard` for every authenticated role area. |
| `lib/supabase/middleware.ts` | If the marker cookie is present and a Supabase user still exists, calls `signOut()` (revokes the refresh token), clears all `sb-*-auth-token*` cookies and the marker, and redirects to `/signin?reason=offline`. If no user exists, clears the stale marker. Also keeps `reason` on `/signin`. |
| `app/signin/page.tsx`, `components/SignInFlow.tsx` | Show "Your session ended because the internet connection was lost. Sign in again to continue." — visible before a university is chosen as well as in the credential panel. |
| `app/api/health/route.ts` | Tiny no-store `ok` probe used by the guard. |
| `middleware.ts` | Excludes `api/health` from the session matcher so the heartbeat does not refresh the Supabase session every 12 seconds. |

The guard does not only hide the page: on reconnect the middleware revokes the
session on Supabase Auth and clears the auth cookies. The old protected URL then
redirects to sign-in until the person authenticates again.

## Local verification (production build)

Command run in the scratch production workspace on `http://localhost:3111`:

```bash
cd "06-srs"
node check-offline-logout.mjs
```

Result — also stored verbatim as `offline-logout-2026-12-19.json`:

```json
{
  "overlayShown": true,
  "overlayMentionsSecurity": true,
  "signInPageShown": true,
  "protectedRedirected": true,
  "signedInAgain": true,
  "pageErrors": []
}
```

Steps exercised by `06-srs/check-offline-logout.mjs`:

1. Sign in as a student (`akib@zzu.edu.cn`) and open `/student`; wait for the
   guard to be ready.
2. `context.setOffline(true)` — the "Connection lost" overlay appears.
3. `context.setOffline(false)` — the app lands on `/signin` and shows
   "Your session ended because the internet connection was lost. Sign in again
   to continue."
4. Open `/student` directly — redirected to `/signin` (no session).
5. Sign in again — lands on `/student`, so the marker does not lock the account.

### Faculty workspace (StaffShell)

The same script was run against the faculty workspace
(`06-srs/check-offline-logout-faculty.mjs`, signed in as
`teacher2@zzu.edu.cn`, opened `/faculty`):

```json
{
  "role": "faculty",
  "overlayShown": true,
  "overlayMentionsSecurity": true,
  "signInPageShown": true,
  "protectedRedirected": true,
  "signedInAgain": true,
  "pageErrors": []
}
```

Stored as `offline-logout-faculty-2026-12-19.json`. Both `StudentShell` and
`StaffShell` mount `SessionGuard`, and all 14 student pages and all 14 faculty
pages use one of those two shells. `DashboardShell` (account password page) is
covered too. The administration area uses `StaffShell`, so it receives the same
guard.

Other checks on the merged code plus this change:

| Check | Result |
|---|---|
| `npx tsc --noEmit` | clean |
| `npm run build` | success |
| `npx vitest run` | 106 passed / 10 files |
| `node scripts/check-i18n.mjs` | 604 keys, 449 phrases, 0 missing |

## Honest limits

- The guard is a client effect. A drop must happen after the workspace has
  hydrated for the overlay to appear; for the demo, wait for the page to finish
  loading before disconnecting Wi-Fi.
- If the device stays offline, the server cannot be contacted, so revocation
  happens on the first request after reconnect (or via the guard's navigation
  when the connection returns). The browser-side UI is already blocked.
- `signOut()` is a global Supabase sign-out, so revoking after an offline drop
  also ends any other active sessions for that account.
- The overlay text is English plus Bangla; it was not added to the four-language
  translation table.
- Live Vercel deployment must be rebuilt from `main` after this commit; the test
  above was run against the local production build, not the live domain (the
  live domain is not reachable from this machine).
