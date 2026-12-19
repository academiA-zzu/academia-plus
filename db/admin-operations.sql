-- =====================================================================
--  AcademiA+ — administration operations
--  Run LAST in the Supabase SQL Editor, after db/identity-access-correction.sql.
--  Idempotent: safe to run twice.
--
--  Adds the storage the admin-only console needs:
--    * account security flags on profiles (forced sign-out / forced reset)
--    * platform settings (maintenance mode)
--    * tenant settings (non-policy display settings only)
--    * canned support replies
--    * broadcast announcement history
--    * user feedback / bug reports
--
--  Deliberately NOT added:
--    * any access to student phone numbers or identity documents for admins;
--    * any change to the 75% attendance threshold or the role model.
-- =====================================================================

-- ---------------------------------------------------------------------
--  1. ACCOUNT SECURITY FLAGS
--     session_revoked_at: set by an admin. Middleware rejects any session
--     whose last sign-in predates this value; the user must sign in again.
--     must_change_password: set by an admin. Middleware keeps the user on
--     /account/password until they choose a new password.
-- ---------------------------------------------------------------------
alter table public.profiles
  add column if not exists session_revoked_at timestamptz,
  add column if not exists must_change_password boolean not null default false,
  add column if not exists password_changed_at timestamptz;

-- Keep the profile guard from db/identity-access-correction.sql, extended
-- with the new account-security columns. Non-admins may only clear their own
-- must_change_password flag and stamp their own password_changed_at; they
-- cannot set must_change_password or touch session_revoked_at.
create or replace function public.guard_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if old.role = 'student' and new.phone is distinct from old.phone then
    raise exception 'Phone number is updated by the faculty who teach the student.';
  end if;

  if public.is_admin() then
    return new;
  end if;

  if new.session_revoked_at is distinct from old.session_revoked_at then
    raise exception 'Only an administrator can change account security flags.';
  end if;

  if new.must_change_password is distinct from old.must_change_password
     and not (old.must_change_password = true and new.must_change_password = false) then
    raise exception 'Only an administrator can require a password reset.';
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

-- ---------------------------------------------------------------------
--  2. PLATFORM SETTINGS (singleton)
--     Readable by anyone so middleware and the /maintenance screen can
--     read the flag without a privileged key. Writable by admins only.
-- ---------------------------------------------------------------------
create table if not exists public.platform_settings (
  id                  boolean primary key default true check (id = true),
  maintenance_mode    boolean not null default false,
  maintenance_message text not null default 'AcademiA+ is briefly unavailable for maintenance. Please check back soon.',
  updated_by          uuid references public.profiles (id) on delete set null,
  updated_at          timestamptz not null default now()
);

insert into public.platform_settings (id)
values (true)
on conflict (id) do nothing;

alter table public.platform_settings enable row level security;

drop policy if exists platform_settings_read on public.platform_settings;
create policy platform_settings_read on public.platform_settings
  for select using (true);

drop policy if exists platform_settings_admin on public.platform_settings;
create policy platform_settings_admin on public.platform_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
--  3. UNIVERSITY / TENANT SETTINGS
--     Display-only operational metadata. Never changes access rules.
-- ---------------------------------------------------------------------
create table if not exists public.university_settings (
  university_slug text primary key,
  timezone        text not null default 'Asia/Shanghai',
  semester_label  text,
  support_note    text,
  updated_by      uuid references public.profiles (id) on delete set null,
  updated_at      timestamptz not null default now()
);

alter table public.university_settings enable row level security;

drop policy if exists university_settings_admin on public.university_settings;
create policy university_settings_admin on public.university_settings
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists trg_university_settings_touch on public.university_settings;
create trigger trg_university_settings_touch
  before update on public.university_settings
  for each row execute function public.touch_updated_at();

-- ---------------------------------------------------------------------
--  4. CANNED SUPPORT REPLIES
-- ---------------------------------------------------------------------
create table if not exists public.support_canned_replies (
  id         uuid primary key default gen_random_uuid(),
  title      text not null check (char_length(title) between 1 and 80),
  body       text not null check (char_length(body) between 1 and 2000),
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.support_canned_replies enable row level security;

drop policy if exists canned_replies_admin on public.support_canned_replies;
create policy canned_replies_admin on public.support_canned_replies
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
--  5. BROADCAST ANNOUNCEMENTS (history)
--     Delivery is written to public.notifications, which users already read.
-- ---------------------------------------------------------------------
create table if not exists public.broadcasts (
  id              uuid primary key default gen_random_uuid(),
  title           text not null check (char_length(title) between 2 and 120),
  body            text not null check (char_length(body) between 2 and 1000),
  audience_role   text check (audience_role is null or audience_role in ('student', 'faculty', 'admin')),
  audience_university text,
  recipient_count integer not null default 0,
  created_by      uuid references public.profiles (id) on delete set null,
  created_at      timestamptz not null default now()
);

alter table public.broadcasts enable row level security;

drop policy if exists broadcasts_admin on public.broadcasts;
create policy broadcasts_admin on public.broadcasts
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------
--  6. FEEDBACK / BUG REPORTS
--     A signed-in user writes their own report and reads their own reports.
--     Administrators triage all reports. No anonymous writes.
-- ---------------------------------------------------------------------
create table if not exists public.feedback_reports (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  category   text not null default 'bug' check (category in ('bug', 'idea', 'other')),
  subject    text not null check (char_length(subject) between 3 and 140),
  body       text not null check (char_length(body) between 5 and 2000),
  page_path  text,
  status     text not null default 'open' check (status in ('open', 'reviewing', 'resolved', 'closed')),
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_feedback_status_time
  on public.feedback_reports (status, created_at desc);

alter table public.feedback_reports enable row level security;

drop policy if exists feedback_self_read on public.feedback_reports;
create policy feedback_self_read on public.feedback_reports
  for select to authenticated
  using (user_id = auth.uid() or public.is_admin());

drop policy if exists feedback_self_insert on public.feedback_reports;
create policy feedback_self_insert on public.feedback_reports
  for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists feedback_admin_update on public.feedback_reports;
create policy feedback_admin_update on public.feedback_reports
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop trigger if exists trg_feedback_touch on public.feedback_reports;
create trigger trg_feedback_touch
  before update on public.feedback_reports
  for each row execute function public.touch_updated_at();

-- =====================================================================
--  END OF ADMIN OPERATIONS
-- =====================================================================
