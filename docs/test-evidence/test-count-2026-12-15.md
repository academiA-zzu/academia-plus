# Test count on `main` — 15 December 2026

Two people measured the same suite on the same morning, on two machines, and
reached the same number. Their runs are kept here side by side; the counts that
came after them are recorded at the end.

## Run 1 — Windows, 10:48 CST

NK's note cites this file; it did not exist, so here is the run it refers to.

**Branch:** `main` at `819f884` (the commit before `2caf02d`; the count is the same
7 files on both).
**Machine:** Windows, Node `v26.15.0`, npm `11.21.3`, vitest `5.1.2`.
**Run:** 15 December 2026, 10:48 CST.

```
> academia-plus@0.1.0 test
> vitest run

 RUN  v5.1.2 E:/academia-plus

 Test Files  7 passed (7)
      Tests  78 passed (78)
   Start at  10:48:30
   Duration  1.18s
```

Type check, same morning:

```
> academia-plus@0.1.0 typecheck
> tsc --noEmit
(no output, exit code 0)
```

### The seven files and their cases

Counted from the files themselves with `grep -c "^ *it("`:

| File | Cases |
|---|---|
| `tests/attendance-core.test.ts` | 21 |
| `tests/document-integrity.test.ts` | 9 |
| `tests/i18n.test.ts` | 5 |
| `tests/migration.test.ts` | 21 |
| `tests/notice-summary.test.ts` | 5 |
| `tests/quiz-core.test.ts` | 12 |
| `tests/uploads.test.ts` | 5 |
| **Total** | **78** |

`tests/i18n.test.ts` is the seventh file; it arrived with the 15 December
mobile/Arabic commit, which is why the older figures of 67 (`docs/test-matrix.md`)
and 69 (`docs/qa-report.md`) are both stale.

## Run 2 — macOS, 15 December

### Why

Three documents quoted different numbers for the same suite: `qa-report.md`
said 69 tests in 6 files, `test-matrix.md` and `test-plan.md` said 67 in 6
files, and `siam-activities-uploads.md` said 67. On 15 December `main` has 7
test files. A number that does not match the repository was replaced rather
than re-used.

### The measurement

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

### Files changed

| File | Before | After |
|---|---|---|
| `docs/qa-report.md` | 69 tests, 6 files | 78 tests, 7 files (15 Dec 2026) |
| `docs/test-matrix.md` §10 | 67 tests, 6 files | 78 tests, 7 files (15 Dec 2026) |
| `docs/test-plan.md` §2 | 67 tests | 78 tests in 7 files |
| `docs/siam-activities-uploads.md` §5 | 67 tests | 78 tests in 7 files |
| `docs/report-chapters.md` §4, §9 | 69 tests | 78 tests in 7 files |
| `docs/test-report-appendix.tex` A.2 | 69 tests in 6 files, 14 Dec | 78 tests in 7 files, 15 Dec |

### Two claims removed at the same time

Both were stale in the same way — the pending items they described have been
proven:

1. **`docs/report-chapters.md` §5** said *"RLS result: pending. The audit is
   task NK-6 on 16 December and needs the service_role key."* It now states the
   measured result: three real accounts and the publishable key only, with no
   skipped check. `db/rls-harness.mjs` line 4 says the harness does not use the
   service key; the key only aims reference ids.
2. **`docs/test-report-appendix.tex` A.5** listed the 18-check RLS report, the
   `/faculty` denial, the signed-URL expiry and the 390 px sweep as pending. All
   four now have a file: `docs/rls-report.md` (RLS), `docs/test-evidence/
   student-faculty-denied-2026-12-14.png` (denial), `docs/security-audit.md`
   line 21 (signed URL, 60 s expiry) and `docs/test-evidence/
   mobile-and-rtl-2026-12-15.md` (390 px).

Still pending, and left as pending: identity-scan re-test, the 20-question EMA
score, the ERD export, and Kenza's final counts.

## Later the same day — 83 tests

Five tests were added after the measurement above, for
`absencesAllowed()` in `lib/attendance-core.ts` (how many sessions a student may
still miss before dropping under 75 %). The suite became **83 tests in 7 files**,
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

## 16 December — 87 tests in 8 files

The identity mask that keeps a passport, visa or permit number off the Today page
(`maskIdentityNumber()` in `lib/student-records.ts`) added an eighth file,
`tests/identity-mask.test.ts`, with four cases: the last four characters are kept,
no more than four are ever visible, a value of four characters or fewer is masked
completely, and surrounding spaces are tolerated.

```
$ npx vitest run
 Test Files  8 passed (8)
      Tests  87 passed (87)
```

`npm run typecheck` reports no errors and `npm run build` completes, on the same
commit that fixes DEF-08, DEF-09 and DEF-10.

`docs/report-chapters.md` (§4, §6, §6 status) and `docs/test-report-appendix.tex`
(A.2, A.4, A.5) carry 87 and eight files. `docs/qa-report.md`,
`docs/test-matrix.md`, `docs/test-plan.md` and `docs/siam-activities-uploads.md`
still say 83 in seven files and need the same one-line change.

`docs/test-evidence/ema-eval-2026-12-15.md` was measured on 15 December and keeps
its 83; `docs/test-evidence/language-selection-2026-12-16.md` was measured on
16 December and keeps its 98 in 9 files.

## 17 December — 101 tests in 10 files

On `main` at `0c74c8e`, 17 December 2026, Node `v26.15.0`, npm `11.21.3`,
vitest `5.1.2`:

```
> academia-plus@0.1.0 test
> vitest run

 RUN  v5.1.2 E:/academia-plus

 Test Files  10 passed (10)
      Tests  101 passed (101)
   Start at  15:32:36
   Duration  740ms (import 53%, tests 17%, transform 15%, worker 14%)
```

`npm run typecheck`: no errors. `npm run build`: passes.

Per-file counts from the vitest JSON report of the same run:

| File | Cases |
|---|---:|
| `tests/attendance-core.test.ts` | 26 |
| `tests/document-integrity.test.ts` | 9 |
| `tests/i18n.test.ts` | 5 |
| `tests/identity-labels.test.ts` | 3 |
| `tests/identity-mask.test.ts` | 4 |
| `tests/locale-codes.test.ts` | 11 |
| `tests/migration.test.ts` | 21 |
| `tests/notice-summary.test.ts` | 5 |
| `tests/quiz-core.test.ts` | 12 |
| `tests/uploads.test.ts` | 5 |
| **Total** | **101** |

Two files since the 16 December count: `tests/locale-codes.test.ts` (11 cases:
`Accept-Language` parsing, weights, fallback to English, and the shared cookie
name) and `tests/identity-labels.test.ts` (3 cases: document labels are named
after the document and translated in every locale).

Documents updated to 101 tests in 10 files (17 Dec 2026): `docs/qa-report.md`
(§1, §6, new §8), `docs/test-matrix.md` (§10), `docs/test-plan.md` (§3),
`docs/siam-activities-uploads.md` (§5), `docs/report-chapters.md` (§4, §6),
`docs/test-report-appendix.tex` (A.2). Dated sections above keep their measured
counts.

## Reproduce

```bash
git checkout main
npm install
npm test
npm run typecheck
```
