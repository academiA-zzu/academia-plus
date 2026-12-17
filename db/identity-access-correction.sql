-- AcademiA+ — corrected role access for student profile and identity documents
-- Run once in the Supabase SQL Editor (New query → paste → Run). Safe to run twice.
--
-- Corrected model:
--   * Students view their profile/visa details. They cannot change them.
--   * Faculty who teach the student's class can view and update them.
--   * Administrators have no access to student identity documents.
--   * Students keep write access only for leave evidence and activity evidence.
--
-- The app enforces the same rules on the server (app/faculty/students and
-- app/student/profile); these policies enforce them in Postgres as well.

-- 1. documents_read: owner, or faculty of the student's class (leave or identity)
drop policy if exists documents_read on public.documents;
create policy documents_read on public.documents
  for select using (
    owner_id = auth.uid()
    or exists (
      select 1 from public.leave_requests l
      where l.id = documents.leave_request_id and public.teaches_class(l.class_id)
    )
    or (
      documents.leave_request_id is null
      and exists (
        select 1
        from public.class_members m
        join public.classes c on c.id = m.class_id
        where m.student_id = documents.owner_id
          and c.faculty_id = auth.uid()
      )
    )
  );

-- 2. Students: insert leave/activity evidence only; never identity rows.
drop policy if exists documents_owner_write on public.documents;

drop policy if exists documents_owner_insert on public.documents;
create policy documents_owner_insert on public.documents
  for insert to authenticated
  with check (
    owner_id = auth.uid()
    and coalesce(ai_extract ->> 'type', '')
      in ('leave_evidence', 'activity_evidence')
  );

drop policy if exists documents_owner_update on public.documents;
create policy documents_owner_update on public.documents
  for update to authenticated
  using (owner_id = auth.uid() and leave_request_id is not null)
  with check (owner_id = auth.uid() and leave_request_id is not null);

drop policy if exists documents_owner_delete on public.documents;
create policy documents_owner_delete on public.documents
  for delete to authenticated
  using (
    owner_id = auth.uid()
    and (leave_request_id is not null or ai_extract ? 'activity_id')
  );

-- 3. Faculty of the student's class may update identity documents.
drop policy if exists documents_faculty_identity_update on public.documents;
create policy documents_faculty_identity_update on public.documents
  for update to authenticated
  using (
    leave_request_id is null
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = documents.owner_id
        and c.faculty_id = auth.uid()
    )
  )
  with check (
    leave_request_id is null
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = documents.owner_id
        and c.faculty_id = auth.uid()
    )
  );

-- 4. Storage: remove administrator access to the private documents bucket.
drop policy if exists documents_admin_all on storage.objects;

-- 5. Phone number: a student can no longer edit it, in the app or directly.
--    The faculty editor updates it through the service-role client (where
--    auth.uid() is null), so that path still works. Administrators keep the
--    account fields they need (name, student ID, email, role, active flag) but
--    cannot change a student's phone number.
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
