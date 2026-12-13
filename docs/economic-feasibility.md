# Economic feasibility — ROI and payback worksheet

**Owner:** Nakhkhottro Mustafi · **Proposal section 6, TELOS → Economic**
**Status:** template. The proposal explicitly says these figures must come from
the team's own time and cost assumptions, not from an invented estimate, so no
numbers are filled in here. Fill the shaded cells, then the formulas give the
answer.

---

## 1. Cost model (fill these in)

| Input | Symbol | Value | Where the number comes from |
|---|---|---|---|
| Team size | N | 5 | WORK_ASSIGNMENT.md |
| Hours per member | H | 48 | WORK_ASSIGNMENT.md |
| Total effort (hours) | T = N × H | 240 | already fixed |
| Value of one student-hour | r | ___ | team's own assumption, state the currency |
| Development cost | Cdev = T × r | ___ | calculated |
| Vercel | Ch | 0 | Hobby tier, used in the demo |
| Supabase | Cd | 0 | Free tier, used in the demo |
| DeepSeek API | Ca | ___ | actual top-up receipt, if any |
| Domain and e-mail | Cdom | 0 | not purchased |
| Total project cost | C = Cdev + Ch + Cd + Ca + Cdom | ___ | calculated |

Everything except the student-time valuation and the AI top-up is genuinely zero
in the demonstration, which is the economic claim the proposal can defend.

## 2. Benefit model (fill these in)

Choose the beneficiary and measure one academic term. Do not mix students and
staff in the same row.

| Benefit | Symbol | Value | How to measure it honestly |
|---|---|---|---|
| Staff minutes saved per attendance session | m | ___ | time the manual register vs. the console in one real class |
| Sessions per week per teacher | s | ___ | count from the routine |
| Teaching weeks in a term | w | ___ | from the academic calendar |
| Teachers using the system | t | ___ | pilot size, not the whole university |
| Staff hourly cost | c | ___ | assumption, state the source |
| Weekly time saved (hours) | B = (m × s × t) ÷ 60 | ___ | calculated |
| Term benefit | Bterm = B × w × c | ___ | calculated |

Optional second benefit, only if it is measured: fewer paper medical
certificates, or fewer students missing the 75 % rule because they were warned
early. Do not add a benefit that cannot be measured in the pilot.

## 3. Results

| Metric | Formula | Result |
|---|---|---|
| Return on investment | ROI = (Bterm − C) ÷ C × 100 % | ___ |
| Payback period | Payback = C ÷ B weeks | ___ |
| Net benefit in the first term | Bterm − C | ___ |

If C is dominated by student time, say so and also report the **cash-only**
payback (C = Ca + Ch + Cd + Cdom), because the two answers differ greatly and a
reviewer will ask which one is being claimed.

## 4. Sensitivity

Repeat the ROI for three cases and put them in one table:

- **Pessimistic:** half the estimated time saving, AI key used every day
- **Expected:** the values above
- **Optimistic:** the measured best class, two more teachers joining

A single ROI number without a sensitivity range is not credible for a system
whose main benefit is time saved.

## 5. Sentence that can go into the report once filled

> Hosting and database costs are zero on the free tiers. Development cost is
> valued at ___ per student-hour across 240 hours, giving a total of ___. Measured
> in one class over one term, the console saves ___ staff-hours per week, which
> pays back the investment in ___ weeks and yields an ROI of ___ % over the term.

Delete the sentence rather than filling it with a guess.
