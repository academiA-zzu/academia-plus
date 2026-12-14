# Routine width, missing translations and Arabic direction — 15 December 2026

Kenza Fadel's first QA run reported DEF-04, DEF-05, DEF-06 and observation
OBS-02. All four are fixed in this commit. Each was measured before and after
with a headless Chrome window at 390 × 844, signed in as the demonstration
student.

## 1. DEF-04 — Routine scrolled sideways at 390 px

**Measured before.** `document.scrollWidth` was **501 px** in a 390 px window.
The card was not the cause; the column was. The page used

```tsx
<div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_1fr]">
```

At 390 px there is no column template, so the single column is sized `auto`,
which means "at least the min-content of the contents". The card's min-content
is its longest unbreakable line — `Introduction to Embedded Systems`,
`Software Requirements Engineering` — so the column grew to **484.5 px** and
the page had to scroll. `truncate` never ran, because the column simply made
room for the whole course name. The Week 15 badge sat at the far edge of that
484 px column, which is why it looked cut off.

**Fixed** in `app/student/routine/page.tsx`:

```tsx
<div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
```

`grid-cols-1` is `repeat(1, minmax(0, 1fr))`, so the column may shrink below the
min-content of its contents and the existing `truncate` finally applies. The
wide layout got the same treatment (`minmax(0, …)`) so a long class name cannot
stretch it either. The same unsafe pattern was in `app/student/quiz/page.tsx`
and was fixed there too.

**Measured after.** `document.scrollWidth` = **390 px**; screenshot
`routine-390-fixed-2026-12-15.png` (full-width card, badge visible, course names
ellipsised).

A sweep of all fourteen student pages at 390 px now reports **390 px** on every
one. `/student/map` reports nine elements wider than the window — Leaflet's own
tiles inside the map's clipped pane — but the document itself does not scroll,
so MOB-01 passes.

## 2. DEF-05 — labels that stayed English

`node scripts/check-i18n.mjs` compares every `t("…")` phrase in `app/`,
`components/` and `lib/` against `lib/i18n.ts`. It found **42 phrases with no
entry**, in 10 files:

| File | Missing |
|---|---|
| `app/student/page.tsx` | 17 (passport, visa, residence permit, phone block) |
| `components/SignInFlow.tsx` | 11 (sign-in screen) |
| `app/student/leave/*` | 6 (upload labels and messages) |
| `app/student/quiz/*` | 3 |
| `app/student/attendance/page.tsx` | 2 |
| `app/student/map/CampusMap.tsx`, `notices/NoticeCard.tsx`, `components/StaffShell.tsx` | 1 each |

All 42 now have Chinese, Bangla, Arabic and French entries. The dictionary grew
from 461 to 518 keys; the checker reports **0 missing**.

Two more English strings were not visible to the checker because they were
never wrapped in `t()` at all:

- `app/student/attendance/AbsenceChart.tsx` hard-coded "missed", "attended",
  "sessions held", the legend and the excused note. It now takes the page's
  translate function as a `t` prop and renders `{m} missed`, `{a} attended`,
  `{n} session(s) held`, `{n} excused by approved leave`, `Attended`, `Missed`.
- The sidebar labels `Activities` and `Profile` were passed through `t()` but had
  no dictionary entry, so they fell back to English. Entries added, together
  with `Present`, `Absent`, `Late`, `Excused` for the attendance history.

Also added: `Absences by class` and its footnote, which the page already passed
through `t()` without an entry.

## 3. DEF-06 — Arabic word order and the floating button

**Word order.** `2 missed · 2 attended` was built from raw numbers and Latin
words inside one right-to-left paragraph, so the bidi algorithm reordered them
("…ed · 2 attended 2"). Each count is now its own `<bdi>` element — an isolated
run whose direction is chosen by its own content — so a number can no longer
drift across the separator.

Measured in Arabic after the fix: the two runs read `غاب 2` and `حضر 2`, and the
card shows `4 جلسة` for four sessions held. Screenshot
`attendance-ar-absences-2026-12-15.png`.

**The floating button.** The support mark is `fixed bottom-5 end-5`, so in Arabic
it sits at the bottom-left, over the start of whatever line happens to be there.
Two changes:

1. Every student page now has `pb-24` at the bottom, so the last line of the page
   is never under the mark.
2. The mark tucks itself away while the reader scrolls down (past 220 px) and
   returns on the first upward scroll, so it never sits on top of the numbers
   being read. The panel stays open if it is open.

Measured: transform goes from `none` to `translateY(106 px)` on scroll down and
back to `none` on scroll up; the document does not scroll (390 px).

## 4. OBS-02 — "1 courses"

`app/student/course-plan/CoursePlanTable.tsx` now picks a singular key when a
semester holds one course: `{n} course · {c} credits`. It reads "Semester 8 ·
1 course · 3 credits". Arabic uses `مقرر واحد`.

## 5. How to re-test

| Case | Steps | Expected |
|---|---|---|
| DEF-04 | Routine at 390 px (Chrome device toolbar) | No sideways scroll; course names end in "…"; Week badge visible |
| DEF-05 | Switch to 中文 / বাংলা / العربية / Français, open Today, Attendance, Leave, sign-in screen | No English labels left |
| DEF-06 | Arabic > Attendance > "Absences by class" | `2 غاب · 2 حضر` stays together; `4 جلسة` correct |
| DEF-06 | Scroll down any page in Arabic | The A+ mark moves out of the way |
| OBS-02 | Course plan > Semester 8 | "1 course", not "1 courses" |

Two scripts make these checks repeatable:

| Command | What it proves |
|---|---|
| `node scripts/check-i18n.mjs` | every phrase a page passes to `t()` has a dictionary entry (currently 0 missing) |
| `node scripts/check-mobile.mjs ar` | all fourteen student pages fit 390 px in Arabic and the support mark tucks away (currently 15/15) |

`check-mobile.mjs` needs a running `npm run dev` and finds Playwright in
`./node_modules`, `../06-srs/node_modules` or `PLAYWRIGHT_FROM`. Add `--shots`
to save screenshots, `SHOT_DIR` to choose where.

Run `node scripts/check-i18n.mjs` before a release: it fails loudly if a new
phrase is added without a translation.
