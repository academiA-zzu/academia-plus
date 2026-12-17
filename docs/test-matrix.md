# Test matrix — KE-2

**Owner:** Kenza · **Task:** KE-2

This is the execution sheet for KE-7. Columns are filled with **PASS**, **FAIL**
or **MANUAL**. `PASS (unit)` means the rule is covered by `npm test`;
`PASS (build)` means the route compiles in `npm run build`. A blank cell means
the check needs the live Supabase project and a second person to confirm it.

The live project is the authority. A green build does not prove Row Level
Security, storage policies or an email flow.

---

## 1. Role × screen access

| Screen | Guest | Student | Faculty | Admin |
|---|---|---|---|---|
| `/` welcome | PASS | redirect to dashboard | redirect | redirect |
| `/signin` | PASS | PASS | PASS | PASS |
| `/student` | redirect | PASS | redirect | redirect |
| `/student/attendance` | redirect | PASS | redirect | redirect |
| `/student/leave` | redirect | PASS | redirect | redirect |
| `/student/activities` | redirect | PASS (build) | redirect | redirect |
| `/student/notices` | redirect | PASS | redirect | redirect |
| `/student/quiz` | redirect | PASS | redirect | redirect |
| `/student/ema` | redirect | PASS | redirect | redirect |
| `/student/course-plan` | redirect | PASS | redirect | redirect |
| `/student/map` | redirect | PASS | redirect | redirect |
| `/faculty` | redirect | redirect | PASS | redirect |
| `/faculty/attendance` | redirect | redirect | PASS | redirect |
| `/faculty/notices` | redirect | redirect | PASS | redirect |
| `/faculty/notices/[id]` | redirect | redirect | PASS (build) | redirect |
| `/faculty/leave` | redirect | redirect | PASS | redirect |
| `/faculty/activities` | redirect | redirect | PASS (build) | redirect |
| `/faculty/quizzes` | redirect | redirect | PASS | redirect |
| `/faculty/progress` | redirect | redirect | PASS | redirect |
| `/faculty/messages` | redirect | redirect | PASS | redirect |
| `/admin` | redirect | redirect | redirect | PASS |
| `/admin/people` | redirect | redirect | redirect | PASS |
| `/admin/classes` | redirect | redirect | redirect | PASS |
| `/admin/audit` | redirect | redirect | redirect | PASS |

Permission rule: hiding a link is not security. Every row above is enforced by
`requireRole()` on the server before a query runs. The manual test is to type
the URL by hand as a student and confirm a redirect, not a page.

---

## 2. Attendance

| Case | Expected | Automated | Live |
|---|---|---|---|
| 0 % attendance | 0.00 %, red, below threshold | PASS (unit) | |
| 100 % attendance | 100.00 %, green | PASS (unit) | |
| 75 % exactly | not below threshold; no red alert | PASS (unit) | |
| 74.9 % | below threshold; alert shown | PASS (unit) | |
| Late arrival | counts as attended, method `code` | PASS (unit) | |
| Excused absence | does not count as attended | PASS (unit) | |
| Old rotating code | rejected | PASS (unit) | |
| Code after 2 minutes | rejected | PASS (unit) | |
| Second check-in | unique constraint refuses | PASS (unit) | |
| Same device, two students | `same_device` flag visible to teacher | PASS (unit) | |
| Outside geofence | flagged, not silently accepted | PASS (unit) | |
| Open session | excluded from the percentage until closed | PASS (unit) | PASS — 15 Dec, session removed afterwards |
| Live code accepted end to end | student types the code, row stored, teacher's roster shows present | MANUAL | PASS — 15 Dec, `docs/test-evidence/st04-live-code-2026-12-15.md` |
| Code screen on the teacher's side | six digits, rotation countdown, close button | MANUAL | PASS — 15 Dec, screenshot in the same file |
| Baseline after the test | 50.00 / 100.00 / 75.00 % unchanged | MANUAL | PASS — session and attendance rows deleted, `attendance_stats` re-read |

---

## 3. Notices

| Case | Expected | Automated | Live |
|---|---|---|---|
| Publish a notice | student sees it newest first | PASS (build) | |
| Pinned notice | appears above unpinned | PASS (build) | |
| Student opens notice | `notice_reads` row inserted | PASS (build) | |
| Faculty count | rises without a manual refresh | PASS (build) | |
| Read receipt page | lists unread students by name | PASS (build) | |
| AI summary, key present | four points, editable | MANUAL | |
| AI key removed | rule-based summary, labelled | PASS (unit) | |
| Edited summary | edited text stored, not the model text | PASS (build) | |

---

## 4. Leave and uploads

| Case | Expected | Automated | Live |
|---|---|---|---|
| End before start | refused on client and server | PASS (unit) | |
| Reason under 5 characters | refused | PASS (unit) | |
| PDF / JPEG / PNG | accepted | PASS (unit) | |
| Other type | refused with a readable message | PASS (unit) | |
| Over 10 MB | refused | PASS (unit) | |
| Same file twice | `duplicate_file` high flag | PASS (unit) | |
| Photoshop PDF | `edited_metadata` warn flag | PASS (unit) | |
| Date outside range | `date_outside_range` warn flag | PASS (unit) | |
| Approve with a note | student sees status and note | PASS (build) | |
| Signed URL after 60 s | stops working | MANUAL | |
| “All classes” request | visible to a teacher of that student | MANUAL | |

---

## 5. Activities

| Case | Expected | Automated | Live |
|---|---|---|---|
| Add activity | pending badge | PASS (build) | |
| Evidence upload | private path, SHA-256 stored | PASS (unit) | |
| Teacher verifies | verified badge, audit row, alert | PASS (build) | |
| Student withdraws pending | row and file removed | PASS (build) | |
| Student deletes verified | refused | PASS (build) | |
| Teacher not teaching student | cannot verify | PASS (build) | |

---

## 6. Quizzes

| Case | Expected | Automated | Live |
|---|---|---|---|
| Correct 3-question submission | exact score | PASS (unit) | |
| Second submission | refused | PASS (unit) | |
| Draft quiz | hidden from student | PASS (unit) | |
| Closed quiz | refused | PASS (unit) | |
| Answer key | never in the student projection | PASS (unit) | |
| Edited question after opening | blocked by the guard trigger | PASS (unit) | |

---

## 7. EMA and AI fallback

| Case | Expected | Automated | Live |
|---|---|---|---|
| “What is my attendance?” | exact stored percentage | PASS (unit) | PASS — 20/20 set, row 1 |
| Unanswerable question | honest fallback, no invented fact | PASS (unit) | PASS — rows 2, 4 and 12 |
| No API key | rule-based answer, `fallback` logged | PASS (unit) | PASS — 20/20 with the key line removed |
| Provider timeout | caller gets a fallback within the budget | PASS (unit) | PASS — every answer arrived in 4–15 s |
| Rate limit exceeded | readable “try later” message | PASS (unit) | |
| AI log row | inserted for every call | MANUAL | PASS — `ai_requests` rows written for the key-on run |

---

## 8. Empty states and errors

| Case | Expected | Automated | Live |
|---|---|---|---|
| New class, no sessions | helpful message, no blank page | PASS (build) | |
| No notices | empty state with next step | PASS (build) | |
| No quiz | “no quiz is open” message | PASS (build) | |
| No leave requests | empty state | PASS (build) | |
| No activities | empty state | PASS (build) | |
| Database error | readable sentence, no stack trace | PASS (build) | |
| 404 | project 404 page | PASS (build) | |

---

## 9. Mobile and accessibility

| Case | Expected | Automated | Live |
|---|---|---|---|
| 390 px width | no horizontal overflow on the student dashboard | MANUAL | |
| Attendance form on a phone | code field usable with the keyboard open | MANUAL | |
| Faculty queue on a tablet | actions reachable | MANUAL | |
| Every input has a label | screen-reader name present | PASS (build) | |
| Keyboard only | sign-in, check-in and publish reachable | MANUAL | |
| Colour contrast | body text and badges pass | MANUAL | |

---

## 10. Sign-off

- Automated suite: `npm test` — 101 tests, 10 files, PASS (re-run 17 Dec 2026).
- Type check: `npm run typecheck` — PASS.
- Production build: `npm run build` — all routes compile, PASS.
- Live run: pending the Supabase project and a second tester. Record the date,
  the URL and the initials of the tester next to each MANUAL row before
  submission.
