-- =====================================================================
--  AcademiA+ — student ↔ teacher messages
--
--  One thread per (student, teacher, class). A thread is created by its first
--  message, so there is no separate table to keep in step. Each side has its
--  own read marker, because "read" means something different to each person.
--
--  HOW TO RUN
--    Supabase → SQL Editor → New query → paste this file → RUN
--    It is safe to run twice: every object is created only if missing and
--    every policy is dropped before it is recreated.
--
--  Why the notify function exists
--    notifications only lets a person write to their own rows. A student
--    therefore cannot insert a row for their teacher directly. notify_user()
--    runs as the owner, checks that the two people really share a class, and
--    then writes the row — nothing else can use it to reach a stranger.
-- =====================================================================

-- ---------------------------------------------------------------------
--  1. MESSAGES
-- ---------------------------------------------------------------------
create table if not exists public.messages (
  id                 uuid primary key default gen_random_uuid(),
  class_id           uuid not null references public.classes (id) on delete cascade,
  student_id         uuid not null references public.profiles (id) on delete cascade,
  faculty_id         uuid not null references public.profiles (id) on delete cascade,
  sender_id          uuid not null references public.profiles (id) on delete cascade,
  body               text not null check (char_length(body) between 1 and 2000),
  created_at         timestamptz not null default now(),
  read_by_student_at timestamptz,
  read_by_faculty_at timestamptz
);

create index if not exists idx_messages_thread
  on public.messages (student_id, faculty_id, created_at);
create index if not exists idx_messages_faculty
  on public.messages (faculty_id, created_at desc);
create index if not exists idx_messages_student
  on public.messages (student_id, created_at desc);

alter table public.messages enable row level security;

-- ---------------------------------------------------------------------
--  2. POLICIES
-- ---------------------------------------------------------------------

-- Both sides of a thread can read it; nobody else, except an administrator.
drop policy if exists messages_read on public.messages;
create policy messages_read on public.messages
  for select using (
    public.is_admin()
    or student_id = auth.uid()
    or faculty_id = auth.uid()
  );

-- A person may only write as themselves, and only into a thread that joins
-- them to the other side through a real class.
drop policy if exists messages_send on public.messages;
create policy messages_send on public.messages
  for insert with check (
    sender_id = auth.uid()
    and (
      (
        student_id = auth.uid()
        and exists (
          select 1 from public.classes c
          where c.id = messages.class_id
            and c.faculty_id = messages.faculty_id
        )
        and exists (
          select 1 from public.class_members m
          where m.class_id = messages.class_id
            and m.student_id = auth.uid()
        )
      )
      or (
        faculty_id = auth.uid()
        and exists (
          select 1 from public.classes c
          where c.id = messages.class_id
            and c.faculty_id = auth.uid()
        )
        and exists (
          select 1 from public.class_members m
          where m.class_id = messages.class_id
            and m.student_id = messages.student_id
        )
      )
    )
  );

-- The recipient marks a message read. A sender cannot edit their own text
-- afterwards, and nothing can be deleted: the record of what was said stays.
drop policy if exists messages_mark_read on public.messages;
create policy messages_mark_read on public.messages
  for update using (
    (student_id = auth.uid() and sender_id <> auth.uid())
    or (faculty_id = auth.uid() and sender_id <> auth.uid())
  )
  with check (
    student_id = auth.uid()
    or faculty_id = auth.uid()
  );

-- Row Level Security decides *which rows* may be updated; it cannot say which
-- columns. Without the guard below, the person marking a thread read could
-- also rewrite the other side's words — the one thing a message must never
-- allow. The trigger pins every field except the reader's own marker.
create or replace function public.messages_immutable()
returns trigger
language plpgsql
as $$
begin
  if new.body       is distinct from old.body
     or new.sender_id is distinct from old.sender_id
     or new.student_id is distinct from old.student_id
     or new.faculty_id is distinct from old.faculty_id
     or new.class_id  is distinct from old.class_id
     or new.created_at is distinct from old.created_at then
    raise exception 'A message cannot be edited after it is sent.';
  end if;

  -- Each side may only set its own marker.
  if auth.uid() is not null then
    if auth.uid() = old.student_id
       and new.read_by_faculty_at is distinct from old.read_by_faculty_at then
      raise exception 'Only the teacher marks their own reading.';
    end if;
    if auth.uid() = old.faculty_id
       and new.read_by_student_at is distinct from old.read_by_student_at then
      raise exception 'Only the student marks their own reading.';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists messages_immutable on public.messages;
create trigger messages_immutable
  before update on public.messages
  for each row execute function public.messages_immutable();

-- ---------------------------------------------------------------------
--  3. NOTIFY A CLASSMATE
-- ---------------------------------------------------------------------
create or replace function public.notify_user(
  target_id uuid,
  kind      text,
  title     text,
  body      text,
  link      text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Signed-in callers only.
  if auth.uid() is null then
    return;
  end if;

  -- Never let a person write to a stranger: the two must share a class, in
  -- either direction, with one of them teaching it.
  if target_id <> auth.uid() and not exists (
    select 1
    from public.class_members m
    join public.classes c on c.id = m.class_id
    where (m.student_id = auth.uid() and c.faculty_id = target_id)
       or (m.student_id = target_id and c.faculty_id = auth.uid())
  ) then
    return;
  end if;

  insert into public.notifications (user_id, kind, title, body, link)
  values (target_id, kind, title, body, link);
end;
$$;

revoke all on function public.notify_user(uuid, text, text, text, text) from public;
grant execute on function public.notify_user(uuid, text, text, text, text)
  to authenticated;

-- ---------------------------------------------------------------------
--  4. WHO TEACHES ME
--
--  A student may read their own profile and no one else's, so the student's
--  contact list cannot read the teacher's row directly. Rather than open the
--  whole profiles table, this function returns the four fields a student
--  needs — name, email, staff number, class — and only for teachers of
--  classes they actually sit in. Phone and address stay private.
-- ---------------------------------------------------------------------
create or replace function public.my_teachers()
returns table (
  faculty_id  uuid,
  full_name   text,
  email       text,
  staff_no    text,
  class_id    uuid,
  class_code  text
)
language sql
stable
security definer
set search_path = public
as $$
  select c.faculty_id, p.full_name, p.email, p.staff_no, c.id, c.code
  from public.class_members m
  join public.classes c  on c.id = m.class_id
  join public.profiles p on p.id = c.faculty_id
  where m.student_id = auth.uid()
    and c.faculty_id is not null
  order by c.code;
$$;

revoke all on function public.my_teachers() from public;
grant execute on function public.my_teachers() to authenticated;
