-- AcademiA+ — the student's teacher directory
--
-- Run this only if db/messaging.sql was applied before my_teachers() was added
-- to it. Safe to run twice. Nothing else is touched.

create or replace function public.my_teachers()
returns table (faculty_id uuid, full_name text, email text, staff_no text, class_id uuid, class_code text)
language sql stable security definer set search_path = public
as $$
  select c.faculty_id, p.full_name, p.email, p.staff_no, c.id, c.code
  from public.class_members m
  join public.classes c on c.id = m.class_id
  join public.profiles p on p.id = c.faculty_id
  where m.student_id = auth.uid() and c.faculty_id is not null
  order by c.code;
$$;

revoke all on function public.my_teachers() from public;
grant execute on function public.my_teachers() to authenticated;
