# Economic feasibility — time saved, in hours

**Owner:** Nakhkhottro Mustafi · **Proposal section 6, TELOS → Economic**
**Status:** rewritten on 17 December 2026. Money is not valued anywhere in this
sheet. The project is a student course project: the team is the developer and is
not paid, no customer is charged, and the one cash item (a personal DeepSeek
top-up paid through WeChat) is not an institutional cost and is not claimed as
one. What can be measured honestly is **teaching time saved against student time
spent**, so every figure below is in hours.

---

## 1. Investment (fixed — nothing to fill)

| Input | Symbol | Value | Source |
|---|---|---|---|
| Team size | N | 5 | WORK_ASSIGNMENT.md |
| Hours per member | H | 48 | WORK_ASSIGNMENT.md |
| Total effort | T = N × H | 240 h | fixed |
| Cash cost | — | not claimed | Vercel Hobby, Supabase Free, no domain or e-mail bought. DeepSeek is a personal top-up by the team lead (WeChat); amount not part of this claim |

Hosting, database and domain are genuinely free in the demonstration. The
investment that does exist is 240 student-hours, spent once.

## 2. Time returned (one number to measure: m)

The pilot is one class, SE-2024-01, on its one faculty account.

| Input | Symbol | Value | Where the number comes from |
|---|---|---|---|
| Staff minutes saved per attendance session | m | ___ | stopwatch: manual register vs console in one real class (protocol in §4) |
| Sessions per week for the class | s | 6.6 | 112 sessions across 17 teaching weeks, counted from `lib/zzu-data.ts` routine |
| Teaching weeks in a term | w | 17 | academic calendar; weeks 18–19 are review and examinations |
| Teachers on the pilot account | t | 1 | one faculty account covers the class |
| Hours saved per week | B = (m × s × t) ÷ 60 | ___ | calculated |
| Hours saved per term | Bterm = B × w | ___ | calculated |

Optional second benefit, only if it is measured: fewer paper medical
certificates, or fewer students missing the 75 % rule because they were warned
early. Do not add a benefit that cannot be measured in the pilot.

## 3. Results

| Metric | Formula | Result |
|---|---|---|
| Hours returned per hour invested (one term) | Bterm ÷ T | ___ |
| Break-even, in teaching weeks | T ÷ B | ___ |
| Break-even, in terms (17 weeks each) | (T ÷ B) ÷ 17 | ___ |

Report the ratio honestly even when it is below 1 in the first term. The 240
hours are coursework (the team learns by building), not a salary the university
pays; the return that matters to the university is the staff hours in
`Bterm`, and the pilot is one class, not the whole school.

## 4. How to measure m (one class, one stopwatch)

A session is two 45-minute halves with a 10-minute break. The register is taken
once per session, so the 90-minute lesson length is **not** part of m.

1. In one real class, time the manual register from the first name called to the
   last mark written: **X minutes**.
2. In the next session of the same class, time the console: open the session,
   read out the code, wait until the roster stops changing: **Y minutes**.
3. **m = X − Y.**

Either Siam or NK runs it; write the two clock readings next to the value so the
number has a date and a class behind it.

## 5. Sensitivity

Repeat §3 for three cases and put them in one table:

- **Pessimistic:** half the measured saving (m ÷ 2)
- **Expected:** the measured m
- **Optimistic:** the best measured class, with a second teacher on the account

A single ratio without a range is not credible for a benefit that is time saved.

## 6. Sentence for the report once m is filled

> Hosting and database run on free tiers and no one is paid, so the investment is
> 240 student-hours. Measured in one class over one term, the attendance console
> saves ___ staff-hours per week (___ per term), which returns the 240 hours in
> ___ teaching weeks (___ terms) at the pilot size.

Delete the sentence rather than filling it with a guess.
