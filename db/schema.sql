-- =====================================================================
--  AcademiA+ — Smart Campus Student Support System
--  PostgreSQL schema for Supabase
--  Team: NK (PM) · Siam · Kenza · Fahim · Akib
--
--  HOW TO RUN
--    1. Open Supabase → SQL Editor → New query
--    2. Paste this whole file, press RUN
--    3. Storage → New bucket → name: documents → Private
--    4. Then run seed.sql
--
--  Design rules
--    * every table has Row Level Security enabled
--    * a student sees only their own rows
--    * a faculty member sees only their own classes
--    * an administrator sees everything
--    * audit_log is append-only
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------
--  ENUM TYPES
-- ---------------------------------------------------------------------
do $$ begin
  create type public.user_role as enum ('student', 'faculty', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.session_status as enum ('scheduled', 'open', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_status as enum ('present', 'late', 'absent', 'excused');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.attendance_method as enum ('code', 'manual', 'import');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.leave_status as enum ('pending', 'approved', 'rejected', 'needs_info');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.activity_category as enum ('academic', 'co_curricular');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.doc_ai_status as enum ('pending', 'extracted', 'flagged', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.quiz_status as enum ('draft', 'open', 'closed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ai_kind as enum ('ema', 'summary', 'doc_check', 'risk');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.ai_status as enum ('ok', 'fallback', 'error');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
--  1. IDENTITY AND STRUCTURE
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  student_no   text unique,
  staff_no     text unique,
  full_name    text not null,
  email        text not null,
  role         public.user_role not null default 'student',
  department   text,
  phone        text,
  avatar_url   text,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.classes (
  id          uuid primary key default gen_random_uuid(),
  code        text not null unique,          -- e.g. SE-2024-01
  name        text not null,
  department  text,
  semester    text,
  faculty_id  uuid references public.profiles (id) on delete set null,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.class_members (
  class_id    uuid not null references public.classes (id) on delete cascade,
  student_id  uuid not null references public.profiles (id) on delete cascade,
  joined_at   timestamptz not null default now(),
  primary key (class_id, student_id)
);

-- ---------------------------------------------------------------------
--  2. ATTENDANCE
-- ---------------------------------------------------------------------
create table if not exists public.sessions (
  id                uuid primary key default gen_random_uuid(),
  class_id          uuid not null references public.classes (id) on delete cascade,
  topic             text,
  session_date      date not null default current_date,
  starts_at         timestamptz,
  ends_at           timestamptz,
  status            public.session_status not null default 'scheduled',
  code_hash         text,                    -- never store the plain code
  code_expires_at   timestamptz,
  code_window_secs  integer not null default 30,
  created_by        uuid references public.profiles (id) on delete set null,
  created_at        timestamptz not null default now()
);

create table if not exists public.attendance (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references public.sessions (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  status       public.attendance_status not null default 'present',
  method       public.attendance_method not null default 'code',
  marked_at    timestamptz not null default now(),
  marked_by    uuid references public.profiles (id) on delete set null,
  device_hash  text,
  ip_address   inet,
  note         text,
  -- one record per student per session: the core anti-duplicate rule
  unique (session_id, student_id)
);

create table if not exists public.attendance_flags (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.sessions (id) on delete cascade,
  student_id  uuid references public.profiles (id) on delete cascade,
  flag_type   text not null,                 -- same_device | expired_code | shared_ip
  detail      jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  3. COMMUNICATION
-- ---------------------------------------------------------------------
create table if not exists public.notices (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.classes (id) on delete cascade,
  author_id    uuid references public.profiles (id) on delete set null,
  title        text not null,
  body         text not null,
  ai_summary   text,                         -- three or four key points
  is_pinned    boolean not null default false,
  published_at timestamptz not null default now(),
  created_at   timestamptz not null default now()
);

create table if not exists public.notice_reads (
  notice_id  uuid not null references public.notices (id) on delete cascade,
  student_id uuid not null references public.profiles (id) on delete cascade,
  read_at    timestamptz not null default now(),
  primary key (notice_id, student_id)
);

create table if not exists public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null,                  -- notice | attendance | leave | quiz
  title      text not null,
  body       text,
  link       text,
  is_read    boolean not null default false,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  4. STUDENT RECORDS
-- ---------------------------------------------------------------------
create table if not exists public.leave_requests (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references public.profiles (id) on delete cascade,
  class_id     uuid references public.classes (id) on delete set null,
  type         text not null default 'personal',   -- medical | personal | official | other
  from_date    date not null,
  to_date      date not null,
  reason       text not null,
  status       public.leave_status not null default 'pending',
  reviewed_by  uuid references public.profiles (id) on delete set null,
  reviewed_at  timestamptz,
  review_note  text,
  created_at   timestamptz not null default now(),
  constraint leave_dates_valid check (to_date >= from_date)
);

create table if not exists public.activities (
  id            uuid primary key default gen_random_uuid(),
  student_id    uuid not null references public.profiles (id) on delete cascade,
  title         text not null,
  category      public.activity_category not null default 'co_curricular',
  role_in_event text,
  activity_date date,
  description   text,
  evidence_path text,                        -- private storage path
  verified_by   uuid references public.profiles (id) on delete set null,
  verified_at   timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists public.documents (
  id              uuid primary key default gen_random_uuid(),
  owner_id        uuid not null references public.profiles (id) on delete cascade,
  leave_request_id uuid references public.leave_requests (id) on delete cascade,
  bucket          text not null default 'documents',
  file_path       text not null,             -- private path, served by signed URL
  file_name       text not null,
  mime_type       text,
  size_bytes      bigint,
  sha256          text,
  ai_status       public.doc_ai_status not null default 'pending',
  ai_extract      jsonb,                     -- {type, dates, issuer, matches_request, confidence}
  uploaded_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  5. ASSESSMENT
-- ---------------------------------------------------------------------
create table if not exists public.quizzes (
  id               uuid primary key default gen_random_uuid(),
  class_id         uuid not null references public.classes (id) on delete cascade,
  title            text not null,
  description      text,
  opens_at         timestamptz,
  closes_at        timestamptz,
  duration_minutes integer,
  total_marks      numeric(6, 2) not null default 100,
  status           public.quiz_status not null default 'draft',
  created_by       uuid references public.profiles (id) on delete set null,
  created_at       timestamptz not null default now()
);

create table if not exists public.quiz_questions (
  id            uuid primary key default gen_random_uuid(),
  quiz_id       uuid not null references public.quizzes (id) on delete cascade,
  prompt        text not null,
  options       jsonb not null default '[]'::jsonb,
  correct_index integer,
  marks         numeric(5, 2) not null default 1,
  order_no      integer not null default 1
);

create table if not exists public.quiz_attempts (
  id           uuid primary key default gen_random_uuid(),
  quiz_id      uuid not null references public.quizzes (id) on delete cascade,
  student_id   uuid not null references public.profiles (id) on delete cascade,
  answers      jsonb not null default '{}'::jsonb,
  score        numeric(6, 2),
  started_at   timestamptz not null default now(),
  submitted_at timestamptz,
  unique (quiz_id, student_id)
);

-- ---------------------------------------------------------------------
--  6. AI AND AUDIT
-- ---------------------------------------------------------------------
create table if not exists public.ai_requests (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid references public.profiles (id) on delete set null,
  kind              public.ai_kind not null,
  model             text,
  prompt_tokens     integer,
  completion_tokens integer,
  latency_ms        integer,
  status            public.ai_status not null default 'ok',
  error             text,
  created_at        timestamptz not null default now()
);

create table if not exists public.audit_log (
  id         bigserial primary key,
  actor_id   uuid references public.profiles (id) on delete set null,
  action     text not null,                  -- create | update | delete | login
  entity     text not null,                  -- table name
  entity_id  uuid,
  before     jsonb,
  after      jsonb,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
--  7. INDEXES
-- ---------------------------------------------------------------------
create index if not exists idx_profiles_role        on public.profiles (role);
create index if not exists idx_members_student      on public.class_members (student_id);
create index if not exists idx_sessions_class_date  on public.sessions (class_id, session_date desc);
create index if not exists idx_attendance_session   on public.attendance (session_id);
create index if not exists idx_attendance_student   on public.attendance (student_id, marked_at desc);
create index if not exists idx_attendance_device    on public.attendance (session_id, device_hash);
create index if not exists idx_notices_class        on public.notices (class_id, published_at desc);
create index if not exists idx_notice_reads_student on public.notice_reads (student_id);
create index if not exists idx_leave_student        on public.leave_requests (student_id, status);
create index if not exists idx_leave_class          on public.leave_requests (class_id, status);
create index if not exists idx_documents_owner      on public.documents (owner_id);
create index if not exists idx_activities_student   on public.activities (student_id, activity_date desc);
create index if not exists idx_ai_user_time         on public.ai_requests (user_id, created_at desc);
create index if not exists idx_audit_entity         on public.audit_log (entity, entity_id, created_at desc);

-- ---------------------------------------------------------------------
--  8. ATTENDANCE PERCENTAGE VIEW
--     percentage = attended sessions / sessions actually held
-- ---------------------------------------------------------------------
create or replace view public.attendance_stats
with (security_invoker = true) as
select m.class_id,
       m.student_id,
       coalesce(h.total, 0)                       as sessions_held,
       coalesce(a.attended, 0)                    as sessions_attended,
       case when coalesce(h.total, 0) = 0 then null
            else round(100.0 * coalesce(a.attended, 0) / h.total, 2)
       end                                        as percentage,
       case when coalesce(h.total, 0) = 0 then false
            when (100.0 * coalesce(a.attended, 0) / h.total) < 75 then true
            else false
       end                                        as below_threshold
from public.class_members m
left join (
  select class_id, count(*) as total
  from public.sessions
  where status = 'closed'
  group by class_id
) h on h.class_id = m.class_id
left join (
  select s.class_id, att.student_id, count(*) as attended
  from public.attendance att
  join public.sessions s on s.id = att.session_id
  where att.status in ('present', 'late') and s.status = 'closed'
  group by s.class_id, att.student_id
) a on a.class_id = m.class_id and a.student_id = m.student_id;

-- ---------------------------------------------------------------------
--  9. HELPER FUNCTIONS
-- ---------------------------------------------------------------------
create or replace function public.my_role() returns public.user_role
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select role = 'admin' from public.profiles where id = auth.uid()), false);
$$;

create or replace function public.is_class_member(p_class uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.class_members
    where class_id = p_class and student_id = auth.uid()
  );
$$;

create or replace function public.teaches_class(p_class uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.classes
    where id = p_class and faculty_id = auth.uid()
  );
$$;

-- ---------------------------------------------------------------------
-- 10. TRIGGERS
-- ---------------------------------------------------------------------

-- updated_at maintenance
create or replace function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_profiles_touch on public.profiles;
create trigger trg_profiles_touch before update on public.profiles
for each row execute function public.touch_updated_at();

-- flag a device used by more than one student in the same session
create or replace function public.flag_shared_device() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  others integer;
begin
  if new.device_hash is null then
    return new;
  end if;

  select count(distinct student_id) into others
  from public.attendance
  where session_id = new.session_id
    and device_hash = new.device_hash
    and student_id <> new.student_id;

  if others > 0 then
    insert into public.attendance_flags (session_id, student_id, flag_type, detail)
    values (new.session_id, new.student_id, 'same_device',
            jsonb_build_object('device_hash', new.device_hash,
                               'other_students', others));
  end if;

  return new;
end $$;

drop trigger if exists trg_attendance_device on public.attendance;
create trigger trg_attendance_device after insert on public.attendance
for each row execute function public.flag_shared_device();

-- create a profile row automatically when an auth user is created
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email, role, student_no)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    new.email,
    coalesce((new.raw_user_meta_data ->> 'role')::public.user_role, 'student'),
    new.raw_user_meta_data ->> 'student_no'
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- 11. ROW LEVEL SECURITY
-- ---------------------------------------------------------------------
alter table public.profiles          enable row level security;
alter table public.classes           enable row level security;
alter table public.class_members     enable row level security;
alter table public.sessions          enable row level security;
alter table public.attendance        enable row level security;
alter table public.attendance_flags  enable row level security;
alter table public.notices           enable row level security;
alter table public.notice_reads      enable row level security;
alter table public.notifications     enable row level security;
alter table public.leave_requests    enable row level security;
alter table public.activities        enable row level security;
alter table public.documents         enable row level security;
alter table public.quizzes           enable row level security;
alter table public.quiz_questions    enable row level security;
alter table public.quiz_attempts     enable row level security;
alter table public.ai_requests       enable row level security;
alter table public.audit_log         enable row level security;

-- profiles
drop policy if exists profiles_self_read on public.profiles;
create policy profiles_self_read on public.profiles
  for select using (id = auth.uid() or public.is_admin());

drop policy if exists profiles_faculty_read on public.profiles;
create policy profiles_faculty_read on public.profiles
  for select using (
    exists (
      select 1 from public.class_members m
      where m.student_id = public.profiles.id and public.teaches_class(m.class_id)
    )
  );

drop policy if exists profiles_self_update on public.profiles;
create policy profiles_self_update on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid() and role = public.my_role());

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
  for all using (public.is_admin()) with check (public.is_admin());

-- classes
drop policy if exists classes_read on public.classes;
create policy classes_read on public.classes
  for select using (
    public.is_admin() or faculty_id = auth.uid() or public.is_class_member(id)
  );

drop policy if exists classes_admin_write on public.classes;
create policy classes_admin_write on public.classes
  for all using (public.is_admin()) with check (public.is_admin());

-- class members
drop policy if exists members_read on public.class_members;
create policy members_read on public.class_members
  for select using (
    public.is_admin() or student_id = auth.uid() or public.teaches_class(class_id)
  );

drop policy if exists members_write on public.class_members;
create policy members_write on public.class_members
  for all using (public.is_admin() or public.teaches_class(class_id))
  with check (public.is_admin() or public.teaches_class(class_id));

-- sessions
drop policy if exists sessions_read on public.sessions;
create policy sessions_read on public.sessions
  for select using (
    public.is_admin() or public.teaches_class(class_id) or public.is_class_member(class_id)
  );

drop policy if exists sessions_write on public.sessions;
create policy sessions_write on public.sessions
  for all using (public.is_admin() or public.teaches_class(class_id))
  with check (public.is_admin() or public.teaches_class(class_id));

-- attendance
drop policy if exists attendance_read on public.attendance;
create policy attendance_read on public.attendance
  for select using (
    public.is_admin()
    or student_id = auth.uid()
    or exists (
      select 1 from public.sessions s
      where s.id = attendance.session_id and public.teaches_class(s.class_id)
    )
  );

drop policy if exists attendance_student_insert on public.attendance;
create policy attendance_student_insert on public.attendance
  for insert with check (
    student_id = auth.uid()
    and exists (
      select 1 from public.sessions s
      where s.id = attendance.session_id
        and s.status = 'open'
        and s.code_expires_at > now()
        and public.is_class_member(s.class_id)
    )
  );

drop policy if exists attendance_faculty_write on public.attendance;
create policy attendance_faculty_write on public.attendance
  for all using (
    public.is_admin()
    or exists (
      select 1 from public.sessions s
      where s.id = attendance.session_id and public.teaches_class(s.class_id)
    )
  )
  with check (
    public.is_admin()
    or exists (
      select 1 from public.sessions s
      where s.id = attendance.session_id and public.teaches_class(s.class_id)
    )
  );

-- attendance flags: staff only
drop policy if exists flags_read on public.attendance_flags;
create policy flags_read on public.attendance_flags
  for select using (
    public.is_admin()
    or exists (
      select 1 from public.sessions s
      where s.id = attendance_flags.session_id and public.teaches_class(s.class_id)
    )
  );

-- notices
drop policy if exists notices_read on public.notices;
create policy notices_read on public.notices
  for select using (
    public.is_admin() or public.teaches_class(class_id) or public.is_class_member(class_id)
  );

drop policy if exists notices_write on public.notices;
create policy notices_write on public.notices
  for all using (public.is_admin() or public.teaches_class(class_id))
  with check (public.is_admin() or public.teaches_class(class_id));

-- notice reads
drop policy if exists reads_self on public.notice_reads;
create policy reads_self on public.notice_reads
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

drop policy if exists reads_faculty on public.notice_reads;
create policy reads_faculty on public.notice_reads
  for select using (
    exists (
      select 1 from public.notices n
      where n.id = notice_reads.notice_id and public.teaches_class(n.class_id)
    )
  );

-- notifications
drop policy if exists notifications_self on public.notifications;
create policy notifications_self on public.notifications
  for all using (user_id = auth.uid() or public.is_admin())
  with check (user_id = auth.uid() or public.is_admin());

-- leave requests
drop policy if exists leave_read on public.leave_requests;
create policy leave_read on public.leave_requests
  for select using (
    public.is_admin() or student_id = auth.uid() or public.teaches_class(class_id)
  );

drop policy if exists leave_student_write on public.leave_requests;
create policy leave_student_write on public.leave_requests
  for insert with check (student_id = auth.uid() and status = 'pending');

drop policy if exists leave_review on public.leave_requests;
create policy leave_review on public.leave_requests
  for update using (public.is_admin() or public.teaches_class(class_id))
  with check (public.is_admin() or public.teaches_class(class_id));

-- activities
drop policy if exists activities_read on public.activities;
create policy activities_read on public.activities
  for select using (
    public.is_admin() or student_id = auth.uid()
    or exists (
      select 1 from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = activities.student_id and c.faculty_id = auth.uid()
    )
  );

drop policy if exists activities_student_write on public.activities;
create policy activities_student_write on public.activities
  for all using (student_id = auth.uid()) with check (student_id = auth.uid());

-- documents: owner and admin only; faculty reach them through the leave request
drop policy if exists documents_read on public.documents;
create policy documents_read on public.documents
  for select using (
    public.is_admin() or owner_id = auth.uid()
    or exists (
      select 1 from public.leave_requests l
      where l.id = documents.leave_request_id and public.teaches_class(l.class_id)
    )
  );

drop policy if exists documents_owner_write on public.documents;
create policy documents_owner_write on public.documents
  for all using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- quizzes
drop policy if exists quizzes_read on public.quizzes;
create policy quizzes_read on public.quizzes
  for select using (
    public.is_admin() or public.teaches_class(class_id)
    or (public.is_class_member(class_id) and status <> 'draft')
  );

drop policy if exists quizzes_write on public.quizzes;
create policy quizzes_write on public.quizzes
  for all using (public.is_admin() or public.teaches_class(class_id))
  with check (public.is_admin() or public.teaches_class(class_id));

drop policy if exists questions_read on public.quiz_questions;
create policy questions_read on public.quiz_questions
  for select using (
    exists (
      select 1 from public.quizzes q
      where q.id = quiz_questions.quiz_id
        and (public.is_admin() or public.teaches_class(q.class_id)
             or (public.is_class_member(q.class_id) and q.status = 'open'))
    )
  );

drop policy if exists questions_write on public.quiz_questions;
create policy questions_write on public.quiz_questions
  for all using (
    exists (select 1 from public.quizzes q
            where q.id = quiz_questions.quiz_id and public.teaches_class(q.class_id))
  )
  with check (
    exists (select 1 from public.quizzes q
            where q.id = quiz_questions.quiz_id and public.teaches_class(q.class_id))
  );

drop policy if exists attempts_self on public.quiz_attempts;
create policy attempts_self on public.quiz_attempts
  for all using (student_id = auth.uid() or public.is_admin())
  with check (student_id = auth.uid());

drop policy if exists attempts_faculty on public.quiz_attempts;
create policy attempts_faculty on public.quiz_attempts
  for select using (
    exists (select 1 from public.quizzes q
            where q.id = quiz_attempts.quiz_id and public.teaches_class(q.class_id))
  );

-- ai_requests: owner can read their own usage; admin reads all
drop policy if exists ai_self on public.ai_requests;
create policy ai_self on public.ai_requests
  for select using (user_id = auth.uid() or public.is_admin());

-- audit_log: append-only, admin reads
drop policy if exists audit_read on public.audit_log;
create policy audit_read on public.audit_log
  for select using (public.is_admin());

drop policy if exists audit_insert on public.audit_log;
create policy audit_insert on public.audit_log
  for insert with check (auth.uid() is not null);

-- nobody may update or delete an audit row (no policy = denied)

-- ---------------------------------------------------------------------
-- 12. STORAGE (run these notes manually in the dashboard)
-- ---------------------------------------------------------------------
-- Storage → New bucket → "documents" → Private
-- Then add this storage policy so a user can read only their own file:
--
--   create policy "own docs read" on storage.objects
--     for select to authenticated
--     using (bucket_id = 'documents' and owner = auth.uid());
--
--   create policy "own docs write" on storage.objects
--     for insert to authenticated
--     with check (bucket_id = 'documents' and owner = auth.uid());
--
-- Files are never served by public URL. The app calls
--   supabase.storage.from('documents').createSignedUrl(path, 60)
-- and the link expires in one minute.

-- =====================================================================
--  END OF SCHEMA
-- =====================================================================
