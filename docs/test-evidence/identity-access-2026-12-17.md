# Profile, visa and phone access — 17 Dec 2026

Role model checked in the running app (production build served on
`http://localhost:3111`) with `06-srs/check-identity-access.mjs`:

| Role | What was checked | Result |
| --- | --- | --- |
| Student (`kenza@zzu.edu.cn`) | `/student/profile` file inputs | only `avatar-file`; no identity or passport upload input |
| Student | View-only notice on the page | present |
| Student | Passport number still visible | yes (`NG8049275`) |
| Student | Horizontal overflow at 1280 px | none (1280 = 1280) |
| Faculty (`siam@zzu.edu.cn`) | `Study progress` row link to the student | 1 link (`/faculty/students/<id>`) |
| Faculty | Passport, visa and residence-permit forms on the page | all three present, passport loaded `NG8049275` |
| Faculty | Saved phone number (same value) | inline status “Phone number saved.”, number unchanged |
| Faculty | Saved passport details (same values) | inline status “Passport details saved.”, record then shows **Verified** |
| Faculty | No scan yet | page says “No scan on file” |
| Faculty | Horizontal overflow at 1280 px | none |
| Admin (`nk@zzu.edu.cn`) | Opening `/faculty/students/<id>` | redirected to `/admin` |
| Admin | Passport input or passport number visible | none |

## How the rules are enforced

- **Student**: `/student/profile` has no identity fields or scan uploads;
  `uploadIdentityScan` was removed from `app/student/profile/actions.ts`, which
  now only accepts a profile photo.
- **Faculty**: new page `/faculty/students/[id]` (linked from Study progress),
  with server actions `saveStudentIdentity` and `saveStudentPhone` in
  `app/faculty/students/actions.ts`. Both call `facultyTeachesStudent()` first
  and only then use the server-side service-role client. Scans open through
  `/faculty/students/[id]/scan` for one minute and only for faculty of the
  student's class.
- **Admin**: no route to identity pages or scans; `requireRole("faculty")`
  redirects administrators to `/admin`.
- **Database**: `db/identity-access-correction.sql` removes administrator access
  from `documents` and `storage.objects`, lets students write only leave and
  activity evidence, lets class faculty read and update identity rows, and
  blocks direct signed-in updates to a student's phone number.

Deck: the same role model is on slides 4, 8, 9, 16, 17 and 18 of
`04-presentation/AcademiA-Plus-Final-Presentation.pptx`.
