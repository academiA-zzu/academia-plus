# Row Level Security sweep — every table

Date: 2026-12-14T10:24:07.802Z
Project: https://nnlkzsbygmdiovgmfmxx.supabase.co

Each table was read through the REST API with three identities: no key, the
student `kenza@zzu.edu.cn`, the teacher `siam@zzu.edu.cn` (admin is shown for
reference). `denied` means the request was refused outright; a number is the
row count the identity could see (`count=exact`, capped read). No service-role
key is involved: this is what a real client can reach.

22 passed · 0 failed · 3 empty shared table(s) · 25 tables

| Table | Anonymous | Student | Faculty | Admin | Expected | Result |
| --- | --- | --- | --- | --- | --- | --- |
| `academic_calendar` | 0 | 0 | 0 | 0 | readable by every signed-in user | EMPTY |
| `activities` | 0 | 0 | 1 | 1 | own rows only, or none | PASS |
| `ai_requests` | 0 | 1 | 0 | 1 | own rows only, or none | PASS |
| `attendance` | 0 | 3 | 11 | 11 | own rows only, or none | PASS |
| `attendance_flags` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |
| `audit_log` | 0 | 0 | 0 | 15 | own rows only, or none | PASS |
| `campus_buildings` | 0 | 0 | 0 | 0 | readable by every signed-in user | EMPTY |
| `class_members` | 0 | 1 | 3 | 3 | own rows only, or none | PASS |
| `class_schedule` | 0 | 0 | 0 | 0 | readable by every signed-in user | EMPTY |
| `classes` | 0 | 1 | 1 | 1 | own rows only, or none | PASS |
| `course_plan` | 0 | 36 | 36 | 36 | readable by every signed-in user | PASS |
| `documents` | 0 | 2 | 0 | 2 | own rows only, or none | PASS |
| `leave_requests` | 0 | 2 | 4 | 4 | own rows only, or none | PASS |
| `messages` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |
| `notice_reads` | 0 | 1 | 2 | 2 | own rows only, or none | PASS |
| `notices` | 0 | 1 | 1 | 1 | own rows only, or none | PASS |
| `notifications` | 0 | 8 | 0 | 9 | own rows only, or none | PASS |
| `profiles` | 0 | 1 | 4 | 41 | own rows only, or none | PASS |
| `quiz_attempts` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |
| `quiz_questions` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |
| `quizzes` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |
| `rate_limit_events` | 0 | 0 | 0 | 0 | no one reads it; only the security-definer function writes | PASS |
| `results` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |
| `sessions` | 0 | 5 | 5 | 5 | own rows only, or none | PASS |
| `support_messages` | 0 | 0 | 0 | 0 | own rows only, or none | PASS |

The anonymous column must be zero or denied everywhere. Identity documents live
in the private `documents` bucket, not in a table any anonymous caller can list.
