# Choosing the language — 16 December 2026

## What was wrong

The interface was reported as arriving in Chinese. Nothing in the code reads the
browser's language: `lib/locale.ts` returned the `academia_locale` cookie or
English, and the switcher wrote that cookie with `max-age=31536000` — one year.
So one tap on 中文, during a demo or a test, pinned that browser to Chinese for a
year, and a shared demonstration laptop stayed Chinese for everyone who used it
afterwards.

Two changes, both small:

1. **A first visit follows the browser.** No cookie now means "read
   `Accept-Language`", so a Chinese browser opens in Chinese and an English one
   in English. The header is read per request and never stored, so a visitor who
   has not chosen anything keeps following their browser instead of being pinned
   to whatever it said the first time.
2. **`?lang=<code>` works on any address**, for one audience at a time. The
   parameter sets the cookie and is then removed by a redirect, so the address
   can be sent to an examiner in Bangla without pinning anyone else who opens
   the plain link.

## Where

| File | Change |
|---|---|
| `lib/locale-codes.ts` | New. The five codes, the cookie name, `isLocale` and `localeFromAcceptLanguage`. Kept separate and tiny because `middleware.ts` runs on the edge: importing `lib/i18n.ts` there would ship the whole dictionary with every request. |
| `lib/locale.ts` | The order is now cookie → `Accept-Language` → English. |
| `middleware.ts` | Handles `?lang=`. A redirect that `updateSession()` already produced (signed-out visitor, bare `/signin`) is left in place and only receives the cookie, so a language link can never walk a visitor into a page they were kept out of. |
| `lib/i18n.ts` | Re-exports the codes from the new module. The 378 phrases are untouched. |
| `tests/locale-codes.test.ts` | New, 11 cases. |

## Verified

Playwright, Chromium, against the local build; `<html lang>` and `dir` read from
the document, not assumed:

| Case | `lang` | `dir` | Cookie after |
|---|---|---|---|
| `Accept-Language: zh-CN`, no cookie | `zh` | ltr | none — nothing stored |
| `Accept-Language: en-US`, no cookie | `en` | ltr | none |
| `/signin?lang=bn` | `bn` | ltr | `academia_locale=bn`, address becomes `/` |
| `/student?lang=zh` while signed in | `zh` | ltr | session survived the redirect |
| `/student?lang=zh` while signed out | `zh` | ltr | stopped at `/signin`, still signed out |
| `/?lang=ar` | `ar` | **rtl** | `academia_locale=ar` |
| `/student?lang=klingon` | unchanged | — | parameter ignored, no redirect loop |
| Cookie `en` + `accept-language: zh-CN` | `en` | ltr | the chosen language wins |

`npx vitest run`: **98 tests in 9 files**. `npx tsc --noEmit`: no errors.
`npm run build`: completes, 49 pages. `node scripts/check-i18n.mjs`: 378 phrases,
0 missing.

## Known gaps this did not touch

These are English-only strings that do not go through `t()`, so they stay English
whatever the language:

- `components/ContactWidget.tsx` — the `sr-only` "Contact and support" label.
- `app/student/profile/ScanUpload.tsx` — "Expiry on the new document", "Attach
  scan" / "Replace scan" / "Uploading…", and the 8 MB hint.

The i18n test only checks phrases passed to `t()`, which is why they were not
caught. Fixing them means adding keys with four translations each.

## Reproduce

```bash
node 06-srs/check-locale.mjs          # the four first-visit cases
node 06-srs/check-locale-session.mjs  # signed-in change, junk parameter
node 06-srs/check-locale-guard.mjs    # signed-out visitor is still stopped
node 06-srs/check-locale-rtl.mjs      # Arabic sets dir=rtl
```
