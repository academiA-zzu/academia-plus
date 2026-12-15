# DEF-07 — a refused duplicate now says why, and keeps the form

Date: 15 December 2026 · Build: `main` + the DEF-07 change, run on
`http://localhost:3000` with the real database and Kenza's demo account
(`kenza@zzu.edu.cn`, SE-2024-01).

## What the tester saw (Kenza, ST-09)

A second request for a date that already had one was refused — no row, no alert
— but the red message was:

> An error occurred in the Server Components render…

The dates, type and reason were cleared while the photo stayed attached
(`25-st09-duplicate-generic-error.jpg`).

## Why it happened

`submitLeave` **threw** an `Error` for every refusal. Next.js replaces the
message of an error thrown inside a server action with the generic sentence
above in a production build, so the reason never reached the browser. React also
resets an uncontrolled `<form>` after an action, which is what emptied the
fields.

## The change

| Before | After |
|---|---|
| `throw new Error("You already have a pending request for these dates…")` | `return { ok: false, code: "duplicate", message, from, to }` |
| exact `from`/`to` match, `status = pending` only | overlap check (`from_date <= to and to_date >= from`), `pending` and `approved` |
| form fields uncontrolled, cleared by React | controlled fields with state, so a refusal keeps every value |
| error `<p>` without a role | `<p role="alert">`, so a screen reader announces the refusal |

`app/student/leave/actions.ts` now returns `LeaveResult` for all eight refusal
paths (invalid dates, short reason, duplicate, rate limit, insert failure,
unreadable file, upload failure, evidence failure) and `{ ok: true }` on
success. `app/student/leave/LeaveForm.tsx` turns the code into a sentence:
`duplicate` becomes *"You already have a request covering {dates}…"* with the
dates formatted in the reader's language, everything else is translated as-is.
If the browser cleared the file input, the chosen file is re-attached.

Four new phrases were added to `lib/i18n.ts` (521 keys, `scripts/check-i18n.mjs`
reports 0 missing): the duplicate sentence, the two validation sentences and
"Could not submit the request."

## Proof

English, Kenza's account, dates 9–11 Dec which already have a pending request:

```
message: "You already have a request covering 9 Dec 2026 – 11 Dec 2026.
          Check “Your requests” below, or choose different dates."
kept   : from=2026-12-09  to=2026-12-11  type=personal
         reason="QA retest DEF-07: duplicate date refusal"
dir    : ltr
```

Arabic (same session, `academia_locale=ar`):

```
message: "لديك طلب يغطي ٩ ديسمبر ٢٠٢٦ – ١١ ديسمبر ٢٠٢٦. راجع «طلباتك» أدناه أو اختر تواريخ أخرى."
kept   : from=2026-12-09  to=2026-12-11
dir    : rtl
```

Screenshots: `def07-duplicate-refusal-2026-12-15.png` (English) and
`def07-duplicate-refusal-ar-2026-12-15.png` (Arabic, right-to-left).

Database after both attempts: **4 leave rows — the same four as before the
test.** Nothing was created, nothing was deleted. No notification was created
either, because the refusal happens before the insert.

## Housekeeping

The two attempts each counted toward the 8-per-hour leave limiter. The five
`rate_limit_events` rows this retest created (`bucket_key like 'leave:%'`,
15 Dec) were deleted so Kenza's own re-test is not blocked; older rows were left
alone. The temporary Playwright script was deleted after the run.

## Still to do

Kenza re-tests ST-09 against the deployed build. The production test cannot be
run from this network: `academia-plus-pi.vercel.app` resolves to a block-page IP
here (see `docs/qa-report.md` note on mobile data).
