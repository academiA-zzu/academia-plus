-- AcademiA+ final SQL: teacher document status and Team support chat
-- Run once in the Supabase SQL Editor. Both parts are safe to run twice.

-- AcademiA+ — document status for teachers, and renewal verification
--
-- Run once in the Supabase SQL Editor (New query → paste → Run).
-- Safe to run twice.
--
-- Why a function: a student's passport is owner-only under RLS, and that must
-- not change. These two functions expose only what a teacher of the student's
-- class needs — the kind of document and its expiry date, never the scan, the
-- passport number, the address or the date of birth.

-- 1. The soonest expiry per student on the signed-in teacher's rosters.
create or replace function public.faculty_document_status()
returns table (
  document_id uuid,
  student_id uuid,
  full_name  text,
  student_no text,
  kind       text,
  expires_on date,
  days_left  integer
)
language sql
stable
security definer
set search_path = public
as $$
  select distinct on (d.owner_id)
         d.id,
         d.owner_id,
         p.full_name,
         p.student_no,
         d.ai_extract ->> 'type',
         (d.ai_extract ->> 'expires_on')::date,
         ((d.ai_extract ->> 'expires_on')::date - current_date)
  from public.documents d
  join public.profiles p on p.id = d.owner_id
  where d.leave_request_id is null
    and d.ai_extract ->> 'expires_on' is not null
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = d.owner_id
        and c.faculty_id = auth.uid()
    )
  order by d.owner_id, (d.ai_extract ->> 'expires_on')::date asc;
$$;

revoke all on function public.faculty_document_status() from public;
grant execute on function public.faculty_document_status() to authenticated;

-- 2. A teacher confirms a student's renewed document. Only a teacher of that
--    student's class can do it, and only the verification fields change.
create or replace function public.verify_document(p_document uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  update public.documents d
  set ai_extract = d.ai_extract
        || jsonb_build_object('verified_by', auth.uid(), 'verified_at', now())
  where d.id = p_document
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = d.owner_id
        and c.faculty_id = auth.uid()
    );
end;
$$;

revoke all on function public.verify_document(uuid) from public;
grant execute on function public.verify_document(uuid) to authenticated;

-- AcademiA+ — Team AcademiA+ live support chat
-- Run once in the Supabase SQL Editor. Safe to run twice.
--
-- One support thread per signed-in user with the admin team. This is separate
-- from student–teacher class messages, so support never depends on enrolment.

create table if not exists public.support_messages (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null check (char_length(body) between 1 and 2000),
  created_at      timestamptz not null default now(),
  read_by_user_at timestamptz,
  read_by_admin_at timestamptz
);

create index if not exists idx_support_messages_user_time
  on public.support_messages (user_id, created_at);

alter table public.support_messages enable row level security;

drop policy if exists support_read on public.support_messages;
create policy support_read on public.support_messages
  for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists support_send on public.support_messages;
create policy support_send on public.support_messages
  for insert with check (
    sender_id = auth.uid()
    and (user_id = auth.uid() or public.is_admin())
  );

drop policy if exists support_mark_read on public.support_messages;
create policy support_mark_read on public.support_messages
  for update using (
    (user_id = auth.uid() and sender_id <> auth.uid())
    or (public.is_admin() and sender_id <> auth.uid())
  ) with check (user_id = auth.uid() or public.is_admin());

-- Text and ownership are immutable; only the other side's read marker changes.
create or replace function public.support_messages_immutable()
returns trigger language plpgsql as $$
begin
  if new.body is distinct from old.body
     or new.user_id is distinct from old.user_id
     or new.sender_id is distinct from old.sender_id
     or new.created_at is distinct from old.created_at then
    raise exception 'A support message cannot be edited after it is sent.';
  end if;

  if auth.uid() = old.user_id
     and new.read_by_admin_at is distinct from old.read_by_admin_at then
    raise exception 'Only the admin marks admin reading.';
  end if;
  if public.is_admin()
     and new.read_by_user_at is distinct from old.read_by_user_at then
    raise exception 'Only the user marks their own reading.';
  end if;
  return new;
end;
$$;

drop trigger if exists support_messages_immutable on public.support_messages;
create trigger support_messages_immutable
  before update on public.support_messages
  for each row execute function public.support_messages_immutable();

-- Notify the admin for a user's message, or the user for an admin's reply.
create or replace function public.support_notify(
  p_user  uuid,
  p_title text,
  p_body  text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  if public.is_admin() then
    insert into public.notifications (user_id, kind, title, body, link)
    values (p_user, 'support', p_title, p_body, '/support');
  else
    insert into public.notifications (user_id, kind, title, body, link)
    select p.id, 'support', p_title, p_body,
           '/admin/support?with=' || p_user::text
    from public.profiles p
    where p.role = 'admin'
    order by p.created_at
    limit 1;
  end if;
end;
$$;

revoke all on function public.support_notify(uuid, text, text) from public;
grant execute on function public.support_notify(uuid, text, text) to authenticated;
