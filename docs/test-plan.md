# Test plan — AcademiA+

**Owner:** Kenza Fadel (Tester / QA) · **Proposal section 8, first deliverable**
**Execution sheets:** `docs/test-matrix.md`, `docs/ai-evaluation.md`
**Results log:** `docs/qa-report.md`

---

## 1. Objective

Prove that the deployed system does what the proposal claims, and that it refuses
what it must refuse. A feature is accepted only when its check is recorded with a
result, a date and a tester — never when it is reported as "working".

## 2. Scope

**In scope**

- Three roles: student, faculty, administrator, on the live Vercel URL
- Attendance (rotating code, 2-minute window, duplicate and device flags)
- Notices with read receipts and the AI-assisted summary
- Leave requests with private evidence and the document pre-check
- Activities with faculty verification
- Quizzes with one server-scored attempt
- EMA with the live model and with the fallback
- Permissions, empty states, errors, 390 px mobile layout

**Out of scope**

- Native mobile applications (excluded by FR-W02)
- Grades, buildings or permits the university has not supplied
- Load testing beyond the 70-student class size in the requirement

## 3. Test levels

| Level | Tool | When it runs |
|---|---|---|
| Unit | `npm test` — 101 tests in 10 files across attendance, quiz, uploads, summary, integrity, i18n, migrations, identity labels/mask and locale codes | before every commit |
| Type check | `npm run typecheck` | before every commit |
| Build | `npm run build` | before every pull request |
| Security | `node db/rls-harness.mjs` — 18 checks with real user sessions | after every migration |
| AI quality | `docs/ai-evaluation.md`, 20 questions, key on and key off | before the demo |
| Manual UI | `docs/test-matrix.md`, role × screen and mobile rows | milestone M3 and before submission |

## 4. Test data

| Account | Role | Used for |
|---|---|---|
| `kenza@zzu.edu.cn` | student, 50.00 % attendance | below-threshold alert, negative RLS checks |
| `fahim@zzu.edu.cn` | student, 100.00 % | positive control, identity records |
| `akib@zzu.edu.cn` | student, exactly 75.00 % | boundary case: 75 % is not below 75 % |
| `siam@zzu.edu.cn` | faculty | roster, notices, leave and activity review |
| `nk@zzu.edu.cn` | administrator | people, classes, audit log |

Files for the upload tests: a clean scanned PDF, a PDF with
`/Producer (Adobe Photoshop …)`, the same file uploaded twice, a PDF dated
outside the leave range, a JPEG over 2 MB, and an `.exe` renamed to `.pdf`.

## 5. Pass criteria

- Every Must Have row in `docs/test-matrix.md` is **PASS** on the live URL
- No student can read another student's attendance, leave, documents or messages
- Every AI feature answers usefully with the key removed
- No invented academic data anywhere: an empty record is shown as empty
- No console errors and no horizontal overflow at 390 px

## 6. Suspension and resume

Stop testing and report immediately if sign-in fails, a migration has not been
applied, or the documents bucket is public. Resume only after the cause is fixed
and the affected rows are re-run.

## 7. Defect reporting

One GitHub issue per defect with: steps to reproduce, expected result, actual
result, screenshot, severity (blocker / high / medium / low) and the account used.
Re-test after the fix and link the closing commit.

Severity guide: a permission leak or data loss is a **blocker**; a broken core
flow is **high**; a wrong label, a misleading empty state or a mobile overflow is
**medium**; wording is **low**.

## 8. Schedule

| Date | Activity |
|---|---|
| 13 Dec | Apply the four migrations, run the RLS harness, save the report |
| 14 Dec | Execute the role × screen matrix on the live URL |
| 15 Dec | AI evaluation with the key on and off; upload and integrity demos |
| 16 Dec | Mobile and accessibility pass; file defects |
| 18 Dec | Re-test fixes, close the matrix |
| 19 Dec | Demo rehearsal with a backup recording |

## 9. Sign-off

Kenza records the final counts in `docs/qa-report.md`: checks passed, checks
failed, defects open with reasons, and the date of the last live run. NK signs
the report before submission.
