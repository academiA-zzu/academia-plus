-- =====================================================================
--  AcademiA+ — Fahim: attendance window and quiz integrity
--
--  Run once in Supabase → SQL Editor, AFTER db/schema.sql and
--  db/student-modules.sql. Safe to run again: every object is guarded.
--
--  What this adds
--    1. an explicit two-minute check-in deadline on a session
--    2. an index on flags and a policy so a student can record their own
--       outside-geofence flag (same-device flags are written by the
--       security-definer trigger that already exists)
--    3. indexes for the quiz list, question order and attempt history
--    4. a database-level guard on quiz_attempts:
--         * the quiz must be open and inside its timetable
--         * the student must be on the class roster
--         * the score is recomputed from the stored answer key, so a hand
--           written API request cannot invent a score
--         * a submitted attempt can never be updated, deleted or submitted
--           a second time
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Two-minute check-in window
-- ---------------------------------------------------------------------
alter table public.sessions
  add column if not exists checkin_closes_at timestamptz;

-- Older open sessions get a deadline from starts_at, or created_at when a
-- legacy row has no starts_at. A session already older than two minutes is
-- therefore closed for student check-in, which is the honest result.
update public.sessions
set checkin_closes_at = coalesce(starts_at, created_at) + interval '2 minutes'
where status = 'open' and checkin_closes_at is null;

create index if not exists idx_sessions_open
  on public.sessions (class_id) where status = 'open';

-- ---------------------------------------------------------------------
-- 2. Attendance flags
-- ---------------------------------------------------------------------
create index if not exists idx_flags_session
  on public.attendance_flags (session_id, created_at desc);

drop policy if exists flags_student_insert on public.attendance_flags;
create policy flags_student_insert on public.attendance_flags
  for insert with check (
    student_id = auth.uid()
    and flag_type in ('outside_geofence', 'location_unverified')
    and exists (
      select 1 from public.sessions s
      where s.id = attendance_flags.session_id
        and s.status = 'open'
        and public.is_class_member(s.class_id)
    )
  );

-- ---------------------------------------------------------------------
-- 3. Quiz indexes
-- ---------------------------------------------------------------------
create index if not exists idx_quizzes_class_status
  on public.quizzes (class_id, status, closes_at);

create index if not exists idx_quiz_questions_order
  on public.quiz_questions (quiz_id, order_no);

create index if not exists idx_quiz_attempts_quiz
  on public.quiz_attempts (quiz_id, submitted_at desc);

-- A student-safe projection of a question: no correct_index. The view runs as
-- its owner (bypassing the table policy) but filters to open quizzes the caller
-- belongs to, so it can never leak another class's questions.
create or replace view public.quiz_questions_public as
select q.id,
       q.quiz_id,
       q.prompt,
       q.options,
       q.marks,
       q.order_no
from public.quiz_questions q
join public.quizzes z on z.id = q.quiz_id
where z.status = 'open'
  and (z.opens_at is null or z.opens_at <= now())
  and (z.closes_at is null or z.closes_at > now())
  and public.is_class_member(z.class_id);

grant select on public.quiz_questions_public to authenticated;

-- Students may read the questions only through the view above. Staff keep
-- direct access because they author the answer key.
drop policy if exists questions_read on public.quiz_questions;
create policy questions_read on public.quiz_questions
  for select using (
    exists (
      select 1 from public.quizzes q
      where q.id = quiz_questions.quiz_id
        and (public.is_admin() or public.teaches_class(q.class_id))
    )
  );

-- ---------------------------------------------------------------------
-- 4. Quiz attempt guard
-- ---------------------------------------------------------------------
create or replace function public.guard_quiz_attempt() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  q public.quizzes%rowtype;
  expected numeric(8, 2);
begin
  -- A submitted attempt is final: no update, no delete, no replacement.
  if tg_op = 'DELETE' then
    if old.submitted_at is not null then
      raise exception 'A submitted quiz attempt cannot be deleted.';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' and old.submitted_at is not null then
    raise exception 'A submitted quiz attempt cannot be changed.';
  end if;

  if new.submitted_at is not null then
    select * into q from public.quizzes where id = new.quiz_id;

    if q.id is null then
      raise exception 'That quiz does not exist.';
    end if;
    if q.status <> 'open' then
      raise exception 'This quiz is not open.';
    end if;
    if q.opens_at is not null and q.opens_at > now() then
      raise exception 'This quiz has not opened yet.';
    end if;
    if q.closes_at is not null and q.closes_at <= now() then
      raise exception 'The closing time for this quiz has passed.';
    end if;
    if not exists (
      select 1 from public.class_members m
      where m.class_id = q.class_id and m.student_id = new.student_id
    ) then
      raise exception 'That student is not on the class roster.';
    end if;

    -- The score is the sum of the stored marks for the answers whose index
    -- matches the stored key. The client's score value is ignored.
    select coalesce(sum(qq.marks), 0) into expected
    from public.quiz_questions qq
    where qq.quiz_id = new.quiz_id
      and qq.correct_index is not null
      and (new.answers ->> qq.id::text) ~ '^[0-9]+$'
      and ((new.answers ->> qq.id::text)::integer = qq.correct_index);

    new.score := round(expected, 2);
  end if;

  return new;
end $$;

drop trigger if exists trg_quiz_attempt_guard on public.quiz_attempts;
create trigger trg_quiz_attempt_guard
  before insert or update or delete on public.quiz_attempts
  for each row execute function public.guard_quiz_attempt();

-- ---------------------------------------------------------------------
-- 5. One call that submits an attempt
-- ---------------------------------------------------------------------
-- The student's browser sends question ids and option indexes only. This
-- function checks the timetable and the roster, requires every question to be
-- answered, computes the score from the stored answer key, and inserts once.
-- Because students can no longer select quiz_questions directly, this function
-- (security definer) is the only place the key is read during an attempt.
create or replace function public.submit_quiz(p_quiz uuid, p_answers jsonb)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  q public.quizzes%rowtype;
  total_marks numeric(8, 2) := 0;
  gained numeric(8, 2) := 0;
  question_count integer := 0;
  answered_count integer := 0;
  attempt_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Sign in first.';
  end if;

  select * into q from public.quizzes where id = p_quiz;
  if q.id is null then
    raise exception 'That quiz does not exist.';
  end if;
  if q.status <> 'open' then
    raise exception 'This quiz is not open.';
  end if;
  if q.opens_at is not null and q.opens_at > now() then
    raise exception 'This quiz has not opened yet.';
  end if;
  if q.closes_at is not null and q.closes_at <= now() then
    raise exception 'The closing time for this quiz has passed.';
  end if;
  if not exists (
    select 1 from public.class_members m
    where m.class_id = q.class_id and m.student_id = auth.uid()
  ) then
    raise exception 'You are not on this class roster.';
  end if;
  if exists (
    select 1 from public.quiz_attempts a
    where a.quiz_id = p_quiz and a.student_id = auth.uid()
  ) then
    raise exception 'You have already submitted this quiz. Only one attempt is allowed.';
  end if;

  select count(*), coalesce(sum(qq.marks), 0)
    into question_count, total_marks
  from public.quiz_questions qq
  where qq.quiz_id = p_quiz;

  if question_count = 0 then
    raise exception 'This quiz has no questions yet.';
  end if;

  select count(*) into answered_count
  from public.quiz_questions qq
  where qq.quiz_id = p_quiz and (p_answers ? qq.id::text);

  if answered_count < question_count then
    raise exception 'Answer every question before submitting.';
  end if;

  select coalesce(sum(qq.marks), 0) into gained
  from public.quiz_questions qq
  where qq.quiz_id = p_quiz
    and qq.correct_index is not null
    and (p_answers ->> qq.id::text) ~ '^[0-9]+$'
    and ((p_answers ->> qq.id::text)::integer = qq.correct_index);

  insert into public.quiz_attempts (quiz_id, student_id, answers, score, submitted_at)
  values (p_quiz, auth.uid(), p_answers, round(gained, 2), now())
  returning id into attempt_id;

  return jsonb_build_object(
    'ok', true,
    'attempt_id', attempt_id,
    'score', round(gained, 2),
    'total_marks', round(total_marks, 2),
    'questions', question_count
  );
exception
  when unique_violation then
    raise exception 'You have already submitted this quiz. Only one attempt is allowed.';
end $$;

grant execute on function public.submit_quiz(uuid, jsonb) to authenticated;

-- ---------------------------------------------------------------------
-- 6. Verification queries (read-only; run them to see the result)
-- ---------------------------------------------------------------------
-- Deadline column exists:
--   select column_name, data_type from information_schema.columns
--   where table_schema = 'public' and table_name = 'sessions'
--     and column_name = 'checkin_closes_at';
--
-- The three quiz indexes exist:
--   select indexname from pg_indexes
--   where schemaname = 'public' and tablename in ('quizzes','quiz_questions','quiz_attempts')
--   order by indexname;
--
-- A student cannot fake a score (run as the student, then roll back):
--   begin;
--   update public.quiz_attempts set score = 999 where student_id = auth.uid();
--   rollback;   -- expected: ERROR: A submitted quiz attempt cannot be changed.
