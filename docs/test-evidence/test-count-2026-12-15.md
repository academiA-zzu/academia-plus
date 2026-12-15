# Test count brought up to date — 15 December 2026

## Why

Three documents quoted different numbers for the same suite: `qa-report.md`
said 69 tests in 6 files, `test-matrix.md` and `test-plan.md` said 67 in 6
files, and `siam-activities-uploads.md` said 67. On 15 December `main` has 7
test files. A number that does not match the repository was replaced rather
than re-used.

## The measurement

Command, run in `AcademiA+/` on 15 December 2026:

```
npx vitest run
```

```
 Test Files  7 passed (7)
      Tests  78 passed (78)
```

The seven files are `attendance-core`, `document-integrity`, `i18n`,
`migration`, `notice-summary`, `quiz-core` and `uploads`.

## Files changed

| File | Before | After |
|---|---|---|
| `docs/qa-report.md` | 69 tests, 6 files | 78 tests, 7 files (15 Dec 2026) |
| `docs/test-matrix.md` §10 | 67 tests, 6 files | 78 tests, 7 files (15 Dec 2026) |
| `docs/test-plan.md` §2 | 67 tests | 78 tests in 7 files |
| `docs/siam-activities-uploads.md` §5 | 67 tests | 78 tests in 7 files |
| `docs/report-chapters.md` §4, §9 | 69 tests | 78 tests in 7 files |
| `docs/test-report-appendix.tex` A.2 | 69 tests in 6 files, 14 Dec | 78 tests in 7 files, 15 Dec |

## Two claims removed at the same time

Both were stale in the same way — the pending items they described have been
proven:

1. **`docs/report-chapters.md` §5** said *"RLS result: pending. The audit is
   task NK-6 on 16 December and needs the service_role key."* It now states the
   measured result: 17 passed, 0 failed, 5 skipped, 22 checks, three real
   accounts and the publishable key only. `db/rls-harness.mjs` line 4 says the
   harness does not use the service key; the key only aims reference ids, and
   the five skips are named in `docs/rls-report.md`.
2. **`docs/test-report-appendix.tex` A.5** listed the 18-check RLS report, the
   `/faculty` denial, the signed-URL expiry and the 390 px sweep as pending. All
   four now have a file: `docs/rls-report.md` (RLS), `docs/test-evidence/
   student-faculty-denied-2026-12-14.png` (denial), `docs/security-audit.md`
   line 21 (signed URL, 60 s expiry) and `docs/test-evidence/
   mobile-and-rtl-2026-12-15.md` (390 px).

Still pending, and left as pending: identity-scan re-test, the 20-question EMA
score, the ERD export, and Kenza's final counts.

---

## Later the same day — 83 tests

Five tests were added after the measurement above, for
`absencesAllowed()` in `lib/attendance-core.ts` (how many sessions a student may
still miss before dropping under 75 %). The suite is now **83 tests in 7 files**,
still failing nothing:

```
$ npx vitest run
 Test Files  7 passed (7)
      Tests  83 passed (83)
```

Every document that quoted 78 was updated again in the same commit
(`qa-report.md`, `test-matrix.md`, `test-plan.md`, `siam-activities-uploads.md`,
`report-chapters.md` §4, §6, `test-report-appendix.tex` A.2). The measurement of
78 above is left as it was taken on the morning of 15 December.
