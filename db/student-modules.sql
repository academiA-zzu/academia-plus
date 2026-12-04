-- AcademiA+ student modules: routine, results, course plan, campus map,
-- and the classroom geofence used when attendance is marked.
--
-- Run once in the Supabase SQL Editor after schema.sql.
-- Safe to run again: every statement is IF NOT EXISTS / IF NOT EXISTS-style.

-- ---------------------------------------------------------------------
-- 1. Classroom geofence on a session (set by faculty when the class starts)
-- ---------------------------------------------------------------------
alter table public.sessions add column if not exists classroom_lat double precision;
alter table public.sessions add column if not exists classroom_lng double precision;
alter table public.sessions add column if not exists geofence_metres integer not null default 150;

-- The student's own reading of where they were when they pressed submit.
-- One reading, at that moment only. No continuous tracking is stored.
alter table public.attendance add column if not exists student_lat double precision;
alter table public.attendance add column if not exists student_lng double precision;
alter table public.attendance add column if not exists distance_metres integer;
alter table public.attendance add column if not exists location_state text not null default 'not_requested';
-- location_state: verified | outside | denied | unavailable | not_requested

-- ---------------------------------------------------------------------
-- 2. Weekly class routine
-- ---------------------------------------------------------------------
create table if not exists public.class_schedule (
  id          uuid primary key default gen_random_uuid(),
  class_id    uuid not null references public.classes (id) on delete cascade,
  weekday     integer not null check (weekday between 0 and 6), -- 0 = Sunday
  start_time  time not null,
  end_time    time not null,
  room        text,
  building_id uuid,
  created_at  timestamptz not null default now(),
  constraint schedule_times_valid check (end_time > start_time)
);

-- ---------------------------------------------------------------------
-- 3. Campus buildings (map markers). Coordinates are real survey data,
--    never invented: a row is added only once someone has verified it.
-- ---------------------------------------------------------------------
create table if not exists public.campus_buildings (
  id          uuid primary key default gen_random_uuid(),
  university  text not null,               -- matches profiles.university
  slug        text not null,               -- zzu, henu, ...
  name        text not null,
  kind        text not null default 'academic', -- academic | library | dorm | admin | other
  lat         double precision not null,
  lng         double precision not null,
  created_at  timestamptz not null default now(),
  unique (slug, name)
);

alter table public.class_schedule
  drop constraint if exists class_schedule_building_id_fkey;
alter table public.class_schedule
  add constraint class_schedule_building_id_fkey
  foreign key (building_id) references public.campus_buildings (id) on delete set null;

-- ---------------------------------------------------------------------
-- 4. Results and course plan. Empty until the university supplies data.
-- ---------------------------------------------------------------------
create table if not exists public.results (
  id          uuid primary key default gen_random_uuid(),
  student_id  uuid not null references public.profiles (id) on delete cascade,
  class_id    uuid references public.classes (id) on delete set null,
  semester    text not null,
  course_code text not null,
  course_name text not null,
  credit      numeric(4, 1),
  score       numeric(5, 2),
  grade       text,
  published_at timestamptz not null default now(),
  unique (student_id, semester, course_code)
);

create table if not exists public.course_plan (
  id          uuid primary key default gen_random_uuid(),
  university  text not null,
  department  text not null,
  semester    text not null,               -- e.g. "2026 Autumn"
  course_code text not null,
  course_name text not null,
  credit      numeric(4, 1),
  prerequisite text,
  created_at  timestamptz not null default now(),
  unique (university, department, semester, course_code)
);

-- ---------------------------------------------------------------------
-- 5. University academic calendar (semester dates, holidays, exam weeks)
-- ---------------------------------------------------------------------
create table if not exists public.academic_calendar (
  id          uuid primary key default gen_random_uuid(),
  university  text not null,
  title       text not null,               -- e.g. "Autumn semester begins"
  kind        text not null default 'other', -- semester | holiday | exam | other
  starts_on   date not null,
  ends_on     date,
  created_at  timestamptz not null default now()
);

alter table public.academic_calendar enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'academic_calendar' and policyname = 'calendar_read') then
    create policy calendar_read on public.academic_calendar for select to authenticated using (true);
  end if;
end $$;

-- ---------------------------------------------------------------------
-- 6. Row Level Security. Students read only what belongs to them; the
--    reference data (schedule, buildings, course plan) is readable by any
--    signed-in user but writable only by service role / faculty tooling.
-- ---------------------------------------------------------------------
alter table public.class_schedule enable row level security;
alter table public.campus_buildings enable row level security;
alter table public.results enable row level security;
alter table public.course_plan enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'class_schedule' and policyname = 'schedule_read') then
    create policy schedule_read on public.class_schedule for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'campus_buildings' and policyname = 'buildings_read') then
    create policy buildings_read on public.campus_buildings for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'course_plan' and policyname = 'course_plan_read') then
    create policy course_plan_read on public.course_plan for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename = 'results' and policyname = 'results_own') then
    create policy results_own on public.results for select to authenticated using (student_id = auth.uid());
  end if;
end $$;
