-- =====================================================================
--  AcademiA+ — AI services, document integrity and rate limits
--  Owner: Kenza (KE-1, KE-4, KE-5) · security support for NK-6
--
--  Run after db/schema.sql, db/student-modules.sql and
--  db/fahim-attendance-quiz.sql:
--      Supabase → SQL Editor → paste this file → RUN
--
--  This migration is idempotent. It adds:
--    * indexes for duplicate checks and the AI log;
--    * the policy that lets a teacher verify an activity;
--    * the policy that lets a teacher open activity evidence;
--    * the policy that lets a signed-in user write their own AI log row;
--    * document_duplicate_count() for cross-student SHA-256 checks;
--    * take_rate_limit() and its private event table.
--
--  The storage bucket `documents` must already exist and be private.
-- =====================================================================

-- ---------------------------------------------------------------------
--  1. INDEXES
-- ---------------------------------------------------------------------
create index if not exists idx_documents_sha
  on public.documents (sha256);

create index if not exists idx_documents_leave
  on public.documents (leave_request_id, uploaded_at desc);

create index if not exists idx_activities_verified
  on public.activities (verified_at, created_at desc);

create index if not exists idx_ai_kind_time
  on public.ai_requests (kind, created_at desc);

-- ---------------------------------------------------------------------
--  2. AI LOG: a signed-in user may write their own row
--     The original schema had a select policy only, so every AI insert was
--     silently refused. The answer still worked, but the audit row vanished.
-- ---------------------------------------------------------------------
drop policy if exists ai_insert on public.ai_requests;
create policy ai_insert on public.ai_requests
  for insert to authenticated
  with check (user_id = auth.uid() or user_id is null);

-- ---------------------------------------------------------------------
--  3. ACTIVITIES: the teacher who teaches the student may verify a record
-- ---------------------------------------------------------------------
drop policy if exists activities_faculty_review on public.activities;
create policy activities_faculty_review on public.activities
  for update
  using (
    exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = activities.student_id
        and c.faculty_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = activities.student_id
        and c.faculty_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
--  4. DOCUMENTS: activity evidence is readable by the student's teacher
--     Leave evidence is already covered by documents_read. This extends the
--     same rule to a document whose ai_extract carries an activity_id.
-- ---------------------------------------------------------------------
drop policy if exists documents_activity_faculty on public.documents;
create policy documents_activity_faculty on public.documents
  for select using (
    exists (
      select 1
      from public.activities a
      join public.class_members m on m.student_id = a.student_id
      join public.classes c on c.id = m.class_id
      where a.id::text = documents.ai_extract ->> 'activity_id'
        and c.faculty_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
--  5. DUPLICATE CHECK
--     A student cannot read another student's documents, so a normal query
--     cannot detect the same certificate being uploaded by two accounts.
--     This function returns a count only: no file name, no owner, no content.
-- ---------------------------------------------------------------------
create or replace function public.document_duplicate_count(p_sha256 text)
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select count(*)::integer
  from public.documents
  where p_sha256 is not null
    and sha256 = p_sha256;
$$;

revoke all on function public.document_duplicate_count(text) from public;
grant execute on function public.document_duplicate_count(text) to authenticated;

-- ---------------------------------------------------------------------
--  6. RATE LIMITS
--     A tiny private event table and one atomic count-and-insert function.
--     No policy is created on the table, so clients cannot read or write it
--     directly; only the security-definer function can.
-- ---------------------------------------------------------------------
create table if not exists public.rate_limit_events (
  id         bigserial primary key,
  bucket_key text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_rate_limit_key_time
  on public.rate_limit_events (bucket_key, created_at desc);

alter table public.rate_limit_events enable row level security;

create or replace function public.take_rate_limit(
  p_key text,
  p_limit integer,
  p_window_seconds integer
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  used integer;
  retry integer;
  window_interval interval;
begin
  if p_key is null or length(trim(p_key)) = 0 then
    return jsonb_build_object(
      'allowed', true,
      'remaining', null,
      'retry_after_seconds', null
    );
  end if;

  if p_limit is null or p_limit < 1 or p_window_seconds is null or p_window_seconds < 1 then
    return jsonb_build_object(
      'allowed', true,
      'remaining', null,
      'retry_after_seconds', null
    );
  end if;

  window_interval := (p_window_seconds::text || ' seconds')::interval;

  -- Keep the table small without needing a scheduled job.
  delete from public.rate_limit_events
  where created_at < now() - interval '2 days';

  select count(*) into used
  from public.rate_limit_events
  where bucket_key = p_key
    and created_at > now() - window_interval;

  if used >= p_limit then
    select greatest(
      1,
      ceil(extract(epoch from (
        min(created_at) + window_interval - now()
      )))
    )::integer
    into retry
    from public.rate_limit_events
    where bucket_key = p_key
      and created_at > now() - window_interval;

    return jsonb_build_object(
      'allowed', false,
      'remaining', 0,
      'retry_after_seconds', coalesce(retry, p_window_seconds)
    );
  end if;

  insert into public.rate_limit_events (bucket_key) values (p_key);

  return jsonb_build_object(
    'allowed', true,
    'remaining', greatest(0, p_limit - used - 1),
    'retry_after_seconds', 0
  );
end $$;

revoke all on function public.take_rate_limit(text, integer, integer) from public;
grant execute on function public.take_rate_limit(text, integer, integer) to authenticated;

-- ---------------------------------------------------------------------
--  7. LEAVE REQUESTS ADDRESSED TO "ALL CLASSES"
--     class_id null means the student's whole timetable. The original policy
--     only matched teaches_class(class_id), so those rows were invisible to
--     every teacher. These policies match the student's classes instead.
-- ---------------------------------------------------------------------
drop policy if exists leave_read_all_classes on public.leave_requests;
create policy leave_read_all_classes on public.leave_requests
  for select using (
    class_id is null
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = leave_requests.student_id
        and c.faculty_id = auth.uid()
    )
  );

drop policy if exists leave_review_all_classes on public.leave_requests;
create policy leave_review_all_classes on public.leave_requests
  for update
  using (
    class_id is null
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = leave_requests.student_id
        and c.faculty_id = auth.uid()
    )
  )
  with check (
    class_id is null
    and exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = leave_requests.student_id
        and c.faculty_id = auth.uid()
    )
  );

-- Evidence attached to an "all classes" request follows the same rule. The
-- base documents_read policy joins teaches_class(l.class_id), which is null
-- for these rows, so without this policy the teacher sees the request but not
-- the medical certificate.
drop policy if exists documents_leave_all_classes on public.documents;
create policy documents_leave_all_classes on public.documents
  for select using (
    exists (
      select 1
      from public.leave_requests l
      join public.class_members m on m.student_id = l.student_id
      join public.classes c on c.id = m.class_id
      where l.id = documents.leave_request_id
        and l.class_id is null
        and c.faculty_id = auth.uid()
    )
  );

-- A student may withdraw their own request while it is still pending. The
-- app pairs this with cancelLeave(), which also removes the stored evidence.
drop policy if exists leave_student_delete on public.leave_requests;
create policy leave_student_delete on public.leave_requests
  for delete using (student_id = auth.uid() and status = 'pending');

-- ---------------------------------------------------------------------
--  8. NOTIFICATIONS: a teacher may alert their own student
--     The base policy only allowed a person to write to themselves, so the
--     "leave approved" and "activity verified" alerts were silently dropped.
-- ---------------------------------------------------------------------
drop policy if exists notifications_teacher_insert on public.notifications;
create policy notifications_teacher_insert on public.notifications
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.class_members m
      join public.classes c on c.id = m.class_id
      where m.student_id = notifications.user_id
        and c.faculty_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------
--  9. STORAGE POLICIES for the private `documents` bucket
--     A browser test on 13 Dec 2026 proved that uploading any file failed
--     with "new row violates row-level security policy" — including the older
--     identity-scan upload. The bucket existed but had no object policies.
--     These rules fix it without making anything public.
--
--     Layout: <auth.uid()>/<leave|activity|identity>/<timestamp>-<filename>
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- Owner: full control of their own folder only.
drop policy if exists documents_owner_insert on storage.objects;
create policy documents_owner_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists documents_owner_read on storage.objects;
create policy documents_owner_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists documents_owner_update on storage.objects;
create policy documents_owner_update on storage.objects
  for update to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists documents_owner_delete on storage.objects;
create policy documents_owner_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Teacher: read the evidence of a student on one of their rosters. Signed URLs
-- are created with the teacher's own session, so without this policy the file
-- opens for the student but fails for the reviewer.
drop policy if exists documents_faculty_read on storage.objects;
create policy documents_faculty_read on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and exists (
      select 1
      from public.documents d
      join public.class_members m on m.student_id = d.owner_id
      join public.classes c on c.id = m.class_id
      where d.file_path = storage.objects.name
        and c.faculty_id = auth.uid()
    )
  );

-- Administrator: full access, consistent with the table policies.
drop policy if exists documents_admin_all on storage.objects;
create policy documents_admin_all on storage.objects
  for all to authenticated
  using (bucket_id = 'documents' and public.is_admin())
  with check (bucket_id = 'documents' and public.is_admin());

-- The bucket must stay private. Students upload to their own folder, and the
-- app opens files only through /student/documents/[id] or
-- /faculty/documents/[id], which create a signed URL with a 60-second life.
-- If uploads still fail after this file has run, check in the dashboard that
-- no broader policy contradicts these, and never make the bucket public.
