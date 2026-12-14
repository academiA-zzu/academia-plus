-- =====================================================================
--  AcademiA+ — account control
--  Sign in with a student/staff ID, and keep administrator-owned profile
--  fields (name, roll number, role, email, status) read-only for students.
--
--  Run after every other migration: db/schema.sql, db/student-modules.sql,
--  db/messaging.sql, db/fahim-attendance-quiz.sql, db/kenza-ai-documents.sql,
--  db/final-support.sql (and db/support-chat.sql where it is used).
--  Idempotent: safe to run twice.
-- =====================================================================

-- ---------------------------------------------------------------------
--  0. UNIVERSITY COLUMN
--     Multi-university accounts need it; older schemas did not have it.
-- ---------------------------------------------------------------------
alter table public.profiles add column if not exists university text;

-- ---------------------------------------------------------------------
--  1. SIGN IN WITH AN ID INSTEAD OF AN EMAIL
--     The administrator issues a roll number; the student types it with their
--     password. This function resolves the email for Supabase Auth. It never
--     returns a password, a name or a role, and the caller still applies the
--     university domain rule before attempting the sign-in.
-- ---------------------------------------------------------------------
create or replace function public.login_email_for_id(p_id text)
returns text
language sql
stable
security definer
set search_path = public
as $$
  select email
  from public.profiles
  where (student_no = trim(p_id) or staff_no = trim(p_id))
    and is_active = true
  limit 1;
$$;

revoke all on function public.login_email_for_id(text) from public;
-- Not granted to anon: roll numbers are sequential, so a public lookup would
-- turn them into a list of student email addresses. The sign-in action resolves
-- an ID through the service-role client on the server instead. Signed-in
-- callers (administrators) may still use the function.
grant execute on function public.login_email_for_id(text) to authenticated;

-- ---------------------------------------------------------------------
--  2. ADMINISTRATOR-OWNED PROFILE FIELDS
--     A student may change their own phone number and profile photo. They may
--     not change their name, roll number, staff number, role, email,
--     university, department or active flag — those belong to the registrar.
--
--     auth.uid() is null for the service key and the SQL editor, so seeds and
--     migrations keep working; the application's own admin acts through
--     is_admin().
-- ---------------------------------------------------------------------
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or public.is_admin() then
    return new;
  end if;

  if new.full_name  is distinct from old.full_name
     or new.student_no is distinct from old.student_no
     or new.staff_no   is distinct from old.staff_no
     or new.role       is distinct from old.role
     or new.email      is distinct from old.email
     or new.university is distinct from old.university
     or new.department is distinct from old.department
     or new.is_active  is distinct from old.is_active then
    raise exception 'Only an administrator can change your name, ID, role, email or account status.';
  end if;

  return new;
end $$;

drop trigger if exists trg_profiles_guard_fields on public.profiles;
create trigger trg_profiles_guard_fields
  before update on public.profiles
  for each row execute function public.guard_profile_fields();
