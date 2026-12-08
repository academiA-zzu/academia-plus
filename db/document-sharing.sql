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
