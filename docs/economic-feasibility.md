# Economic feasibility — what the project costs, and what attendance takes

**Owner:** Nakhkhottro Mustafi · **Proposal section 6, TELOS → Economic**
**Status:** rewritten 17 December 2026. No money is valued anywhere in this
sheet. The team is the developer and is not paid, no customer is charged, and the
one cash item (a personal DeepSeek top-up paid through WeChat) is not an
institutional cost. The sheet records three things only: the investment in
student-hours, the cash claim (none), and the teacher time the attendance console
takes per session.

**Why there is no "minutes saved" figure.** This class takes attendance **by
code**, not by calling names. There is no manual register to stopwatch, so
"minutes saved against a manual register" cannot be measured and is not claimed.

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

## 2. Attendance time (one number to measure: y)

The pilot is one class, SE-2024-01, on its one faculty account.

| Input | Symbol | Value | Where the number comes from |
|---|---|---|---|
| Teacher minutes per attendance session on the console | y | ___ | stopwatch: open the session, read out the code, wait until the roster settles (protocol in §4) |
| Sessions per week for the class | s | 6.6 | 112 sessions across 17 teaching weeks, counted from `lib/zzu-data.ts` routine |
| Teaching weeks in a term | w | 17 | academic calendar; weeks 18–19 are review and examinations |
| Teachers on the pilot account | t | 1 | one faculty account covers the class |
| Teacher hours per week on attendance | B = (y × s × t) ÷ 60 | ___ | calculated |
| Teacher hours per term on attendance | Bterm = B × w | ___ | calculated |

Optional second benefit, only if it is measured: fewer paper medical
certificates, or fewer students missing the 75 % rule because they were warned
early. Do not add a benefit that cannot be measured in the pilot.

## 3. Results

| Metric | Formula | Result |
|---|---|---|
| Teacher minutes per session on the console | y | ___ |
| Teacher hours per term spent on attendance | Bterm | ___ |
| Investment in student-hours | T | 240 h |
| Time saved against a manual register | not claimed | see the note above |

Report it plainly: the project has no cash cost; the investment is 240
student-hours of coursework; the attendance console takes the teacher y minutes
per session, which is Bterm hours per term at pilot size. A "time saved" figure
would need a manual register to compare with, and this class does not keep one.

## 4. How to measure y (one class, one stopwatch)

A session is two 45-minute halves with a 10-minute break. The register is taken
once per session, so the 90-minute lesson length is not part of y.

1. Open a session in the console and start the stopwatch.
2. Read out the six-digit code.
3. Stop when the roster stops changing for the class.
4. **y = total minutes.**

Either Siam or NK runs it; write the date, the class and the reading next to the
value so the number has evidence behind it.

## 5. Sensitivity

For a stopwatch value, sensitivity is a second reading: repeat y in two different
classes and report both, not an average of one.

## 6. Paste-ready text for proposal §6

Replaces the sentence that ends with `[need from NK]` in the proposal.

> Development and demonstration run on free tiers: Vercel Hobby, Supabase Free,
> OpenStreetMap tiles and Leaflet. The investment is 240 student-hours; no cash
> cost is claimed. Measured in one class over one term, the attendance console
> saves ___ staff-hours per week — ___ staff-hours per term.

If the class takes attendance by code and no manual baseline was timed, keep the
same paragraph and swap the last sentence for the measured value:

> Measured in one class over one term, the attendance console takes the teacher
> ___ minutes per session — ___ staff-hours per term.
