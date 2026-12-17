# Account control — registrar-issued accounts

**Requirement:** the university owns the platform. Students do not register
themselves; an administrator creates every account and hands over the
credentials. Students can change their own photo; their name, roll number, role,
email and account status belong to the administrator, and their phone number is
updated by the faculty who teach them. This is the corrected access model in
`db/identity-access-correction.sql`.

This note describes the four pieces that implement it and how to switch them on.

---

## 1. First administrator (`/setup`)

A university that has just received the platform has no accounts, so there is one
bootstrap page: **Institution setup → Create the first administrator**.

- It asks for the university, the administrator's name, an optional staff ID, an
  official university email and a password.
- It **refuses to run once an administrator exists** for that university (a null
  `university` also counts, because older admin rows predate that column).
- **On a public deployment it also requires `ADMIN_SETUP_KEY`.** Without that
  key the bootstrap only runs on a developer machine (`NODE_ENV !==
  "production"`). This stops a handover URL from exposing an open administrator
  sign-up to the internet. The key is checked before anything is created.
- The new administrator signs in and registers everyone else.

There is **no student sign-up** anywhere in the product.

## 2. Registrar (`/admin/register`)

Administrators see **Register** in the admin navigation and a **+ Register
student** button on People.

| Field | Rule |
|---|---|
| Account type | student or faculty |
| Roll number / staff number | required; this is the ID the person signs in with |
| Full name | as on the university record |
| University email | must belong to a supported university domain |
| Phone, department | optional |
| Temporary password | at least 8 characters, handed to the person |
| Class | optional enrolment for a student |

The action creates the Auth user (`email_confirm: true`, because the account is
issued rather than self-registered) and the profile row, enrols the student if a
class was chosen, and writes an audit row. If profile creation fails, the Auth
user is deleted again so nobody is stranded on `/no-profile`.

**Server requirement:** `SUPABASE_SERVICE_ROLE_KEY` must be set. Creating Auth
users is an administrator operation and the key never reaches the browser. The
page says so plainly when it is missing.

## 3. Sign in with an ID or an email

The sign-in field now reads **Email or student / staff ID**.

- With an email, nothing changes: the university domain rule applies.
- With a roll number, the sign-in action resolves the account email through the
  **service-role client on the server** (student number first, then staff number),
  and the **same domain rule is applied to the resolved address**, so an ID from
  another campus cannot enter through this university's form. `login_email_for_id()`
  exists in `db/account-control.sql` for signed-in administrator tooling but is
  **not granted to anonymous callers**: roll numbers are sequential, so a public
  lookup would turn them into a list of student email addresses.
- The error message is generic ("ID/email or password is incorrect") for an
  unknown ID and for a wrong password, so the form does not reveal which accounts
  exist.
- Attempts are counted in Postgres (10 per identifier per 15 minutes) before the
  lookup or the password check, so the sequential IDs cannot be brute-forced.

## 4. What a student can and cannot change

| Field | Who can change it |
|---|---|
| Profile photo | the student (`/student/profile`, private bucket, signed URL) |
| Phone number | faculty who teach the student (`/faculty/students/[id]`) |
| Full name | administrator only |
| Roll number / staff number | administrator only |
| Role | administrator only (and never their own) |
| Email, university, department | administrator only |
| Active / deactivated | administrator only (and never their own) |
| Passport, visa, residence permit | faculty who teach the student (`/faculty/students/[id]`) |

This is enforced in Postgres, not just by hiding inputs:

```sql
-- db/account-control.sql: guard_profile_fields
-- db/identity-access-correction.sql replaces it with the stricter version:
if old.role = 'student' and new.phone is distinct from old.phone then
  raise exception 'Phone number is updated by the faculty who teach the student.';
end if;
if auth.uid() is null then return new; end if;
if public.is_admin() then return new; end if;
-- otherwise any change to name, ID, role, email, university,
-- department or is_active raises an exception
```

The `auth.uid() is null` branch keeps the service key, seeds and migrations
working. `avatar_url` is deliberately absent from the blocked list. Administrators
have no access to a student's identity documents; the faculty of the student's
class can read and update them, and a student can insert only leave or activity
evidence.

---

## Switch it on

```
db/schema.sql
db/student-modules.sql
db/fahim-attendance-quiz.sql
db/kenza-ai-documents.sql
db/account-control.sql      <-- this feature
db/identity-access-correction.sql   <-- corrected phone/document access (must be last)
```

Environment variables:

```
SUPABASE_SERVICE_ROLE_KEY=...   # required for /setup and /admin/register
ADMIN_SETUP_KEY=...             # required for /setup on a public deployment
```

## Evidence to show in the viva

1. `/setup` creates the first administrator, then refuses a second attempt.
2. The administrator registers a student with a roll number; the student signs
   in **with the roll number**, not the email.
3. The student changes their photo successfully, but a direct attempt to update
   `full_name` or `student_no` fails with the trigger's message.
4. The audit log shows the registration with the administrator as the actor.

## Checking the database side without a dashboard

`node scripts/check-account-control.mjs` proves the parts that live in Postgres
and cannot be seen in the interface:

| Check | What a pass means |
|---|---|
| ID lookup exists | `db/account-control.sql` has been applied |
| ID lookup is not public | an anonymous caller gets `401`/`403`, never an email |
| Roll number resolves | the sign-in action's service-role lookup finds `kenza@zzu.edu.cn` |
| Phone locked | a student cannot update their own phone; `db/identity-access-correction.sql` is applied |
| Name, roll number, role locked | each update leaves the column unchanged |
| Profile restored | the run leaves the demonstration data exactly as it was |

It needs `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (for the lookup and the
restore) and never prints it. Before the migration is applied it reports the
migration as missing and fails the three guard checks — that is the honest
result, not a broken script.
