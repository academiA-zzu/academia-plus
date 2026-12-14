# Row Level Security report

Date: 2026-12-14T11:36:34.749Z
Project: https://nnlkzsbygmdiovgmfmxx.supabase.co
Student A: kenza@zzu.edu.cn · Student B: fahim@zzu.edu.cn · Faculty: siam@zzu.edu.cn

17 passed · 0 failed · 5 skipped · 22 checks

| # | Check | Result | Detail |
|---|---|---|---|
| 1 | student cannot read another student's attendance | PASS | 0 row(s) visible |
| 2 | student cannot read another student's leave_requests | PASS | 0 row(s) visible |
| 3 | student cannot read another student's documents | PASS | 0 row(s) visible |
| 4 | student cannot read another student's profiles | PASS | 0 row(s) visible |
| 5 | student cannot read another student's quiz_attempts | PASS | 0 row(s) visible |
| 6 | student cannot read another student's activities | PASS | 0 row(s) visible |
| 7 | student cannot read another student's notifications | PASS | 0 row(s) visible |
| 8 | student cannot read another student's notice_reads | PASS | 0 row(s) visible |
| 9 | student cannot read another student's ai_requests | PASS | 0 row(s) visible |
| 10 | student cannot read audit_log | PASS | 0 row(s) visible |
| 11 | student cannot read rate_limit_events | PASS | 0 row(s) visible |
| 12 | student cannot read another student's messages | PASS | 0 row(s) visible |
| 13 | student cannot read classes of a class they did not join | SKIP | only one class exists in this project |
| 14 | student cannot read notices of a class they did not join | SKIP | only one class exists in this project |
| 15 | student cannot read sessions of a class they did not join | SKIP | only one class exists in this project |
| 16 | student cannot read quizzes of a class they did not join | SKIP | only one class exists in this project |
| 17 | student cannot promote themselves to admin | PASS | update refused (42501); role=student |
| 18 | positive control: student reads their own profile | PASS | 1 row |
| 19 | positive control: student reads their own attendance | PASS | 3 own row(s) visible |
| 20 | faculty cannot read a document of a student they do not teach | SKIP | both demo students are on this teacher's roster |
| 21 | faculty cannot read another teacher's classes | PASS | 0 foreign class(es) visible |
| 22 | positive control: faculty reads their own classes | PASS | 1 class(es) |

Negative checks expect zero visible rows or an RLS refusal. Positive
controls prove the session can read its own rows, so an empty table cannot
make the whole report look green.
