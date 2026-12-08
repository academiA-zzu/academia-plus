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
