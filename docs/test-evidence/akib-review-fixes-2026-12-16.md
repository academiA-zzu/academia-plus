# Akib's interface review · the five changes, and the Profile translation

**16 December 2026 · NK**

Akib's review (`docs/task3-ui-ux-review.md`, 15 December) listed six findings.
Finding 1, masking identity numbers on Today, was already fixed and is recorded
in `def08-def10-2026-12-16.md`. This note covers the other five, plus the reason
they took longer than five edits: the Profile page had never been translated, so
correcting its labels in English would have failed QA in the other four
languages.

## What changed

| # | File | Change |
|---|---|---|
| 3 | `lib/student-records.ts`, `app/student/profile/page.tsx` | `documentNumberLabel(kind)` returns “Passport number”, “Visa number”, “Permit number” or “Document number” from the document type. The old inline test only asked whether the record was a passport, so a permit card read “Visa number”. |
| 4 | `app/student/profile/page.tsx` | The header name wraps (`break-words`) instead of `truncate`, and carries a `title` with the full name. |
| 5 | `app/student/profile/ScanUpload.tsx` | Each file input gets `aria-label="Attach a {document} scan"`. The result is announced through `role="status"` on success and `role="alert"` on failure, in green or red. |
| 6 | `app/student/leave/page.tsx` | Above the three download cards: “Manage passport, visa and residence permit in Profile”, linking to `/student/profile`. |
| 2 | `app/student/page.tsx` | The attendance advice sits under the ring on phones (`flex-col`, `sm:flex-row` from 640 px) and reads at 14 px instead of 11 px. |

Also in the same commit:

- `app/student/profile/page.tsx` now translates every label, card title, empty
  state and hint (81 new dictionary entries).
- `app/student/profile/AvatarUpload.tsx`, `components/ContactWidget.tsx`: the
  remaining hardcoded English in both components is translated.
- `app/layout.tsx`: `ContactWidget` was rendered **outside** `LocaleProvider`,
  so any `useT()` inside it threw `useLocale must be used inside LocaleProvider`
  and the whole site returned 500. It now renders inside the provider.
- `tests/identity-labels.test.ts` (new, 3 cases): the label mapping, and that the
  Chinese and Arabic dictionary holds an entry for every label the mapping can
  return.

## How it was checked

`06-srs/check-akib-fixes.mjs`, local Chromium at 390 × 844, signed in as a
student with a passport and a visa on file.

| Check | Result |
|---|---|
| `/student/profile` at 390 px, English | `scrollWidth` 390 |
| Same, Chinese | `scrollWidth` 390, heading 个人资料与文件 |
| Same, Arabic | `scrollWidth` 390, `dir="rtl"`, heading الملف الشخصي والمستندات |
| File inputs in English | “Profile photo (JPG or PNG, max 5 MB)”, “Attach a Passport scan”, “Attach a Visa scan”, “Attach a Residence permit scan” |
| File inputs in Arabic | …, “أرفق مسحًا ضوئيًا — جواز السفر”, “أرفق مسحًا ضوئيًا — التأشيرة”, “أرفق مسحًا ضوئيًا — تصريح الإقامة” |
| Long name in the header | full text present, `scrollWidth == clientWidth` (no clipping), `title` carries the name |
| `/student/leave` at 390 px | `scrollWidth` 390; the Profile link is in the page body and precedes the download cards |
| `/student` attendance advice | 14 px, top edge below the ring, no page overflow |
| Complete document numbers on Today | none matched by `\b[A-Z]{1,2}\d{7,}\b` |

`npx vitest run` → **101 passed / 10 files**. `npx tsc --noEmit` → clean.
`npm run build` → 49 pages, clean. `node scripts/check-i18n.mjs` → 604 keys,
456 phrases used, **0 missing**.

## Limits

- The **permit** label cannot be seen on the live site: no student record carries
  a residence permit, so the card renders its empty state. The mapping is
  therefore proven by the unit test, not by a screenshot.
- “No file chosen” and “Choose File” inside a file input are drawn by the browser
  in the browser's own language; a page cannot translate them. Testers comparing
  languages will still see those two phrases in English.
- Values inside the document cards (authority, place of issue, nationality) are
  stored data and are shown as supplied, not translated.
- Screen-reader announcement of the new `role="status"` / `role="alert"`
  regions was not exercised with an actual screen reader; only the DOM
  attributes are asserted.
