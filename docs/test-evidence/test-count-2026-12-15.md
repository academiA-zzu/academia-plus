# Test count on `main` — 15 December 2026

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

## The seven files and their cases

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

## Reproduce

```bash
git checkout main
npm install
npm test
npm run typecheck
```
