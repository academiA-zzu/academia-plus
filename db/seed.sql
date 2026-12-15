-- =====================================================================
--  AcademiA+ — demo seed data
--  Run AFTER schema.sql
--
--  BEFORE RUNNING
--    1. Create four users in Supabase → Authentication → Users:
--         nk@zzu.edu.cn      (admin)
--         siam@zzu.edu.cn    (faculty)
--         kenza@zzu.edu.cn   (student)
--         fahim@zzu.edu.cn   (student)
--         akib@zzu.edu.cn    (student)
--    2. Replace the five email addresses below with the real ones.
--    3. Run this file.
--
--  What it creates
--    1 class · 5 people · 4 sessions · 1 notice with a read receipt
--    1 leave request, so the faculty screen has something to review
--  Kenza ends on 50.00 % so the 75 % alert has something to fire on.
--  Akib ends on exactly 75.00 % - the boundary case: 75 % is not below 75 %.
-- =====================================================================

do $$
declare
  v_nk    uuid;
  v_siam  uuid;
  v_kenza uuid;
  v_fahim uuid;
  v_akib  uuid;

  v_class   uuid;
  v_s0      uuid;
  v_s_notice uuid;
  v_session uuid;
  v_leave   uuid;
  v_i       integer;
begin
  -- 1. resolve profiles -------------------------------------------------
  select id into v_nk    from public.profiles where lower(email) = 'nk@zzu.edu.cn';
  select id into v_siam  from public.profiles where lower(email) = 'siam@zzu.edu.cn';
  select id into v_kenza from public.profiles where lower(email) = 'kenza@zzu.edu.cn';
  select id into v_fahim from public.profiles where lower(email) = 'fahim@zzu.edu.cn';
  select id into v_akib  from public.profiles where lower(email) = 'akib@zzu.edu.cn';

  if v_nk is null or v_siam is null or v_kenza is null
     or v_fahim is null or v_akib is null then
    raise exception 'Create the five auth users first, then edit the emails at the top of seed.sql';
  end if;

  -- 2. roles ------------------------------------------------------------
-- Student numbers below are placeholders on purpose: the repository is public, so no
-- real roll number of a teammate is published.
  update public.profiles set role = 'admin'   where id = v_nk;
  update public.profiles set role = 'faculty' where id = v_siam;
  update public.profiles set role = 'student' where id in (v_kenza, v_fahim, v_akib);

  update public.profiles set student_no = '202480090001' where id = v_kenza;
  update public.profiles set student_no = '202480090002' where id = v_fahim;
  update public.profiles set student_no = '202480090003' where id = v_akib;
  update public.profiles set staff_no   = 'ZZU-SE-001'   where id = v_siam;

  -- 2b. names — the dashboard does not ask for one, so set them here
  update public.profiles set full_name = 'Nakhkhottro Mustafi'    where id = v_nk;
  update public.profiles set full_name = 'Asibur Rahman Siam'     where id = v_siam;
  update public.profiles set full_name = 'Kenza Fadel'            where id = v_kenza;
  update public.profiles set full_name = 'Fahim MD Furkan Ahamed' where id = v_fahim;
  update public.profiles set full_name = 'Akibul Islam Imon'      where id = v_akib;

  -- 3. class ------------------------------------------------------------
  insert into public.classes (code, name, department, semester, faculty_id)
  values ('SE-2024-01', 'Software Engineering 2024 Batch 1',
          'School of Computer and Artificial Intelligence', '2026-Fall', v_siam)
  on conflict (code) do update set faculty_id = excluded.faculty_id
  returning id into v_class;

  insert into public.class_members (class_id, student_id)
  values (v_class, v_kenza), (v_class, v_fahim), (v_class, v_akib)
  on conflict do nothing;

  -- 3b. idempotency guard: never add the same history twice
  if exists (select 1 from public.sessions where class_id = v_class) then
    raise notice 'Seed already applied to this class; nothing added.';
    return;
  end if;

  -- 4. four past sessions ----------------------------------------------
  for v_i in 1..4 loop
    insert into public.sessions (class_id, topic, session_date, status, created_by)
    values (v_class,
            'Lecture ' || v_i,
            current_date - (v_i * 7),
            'closed',
            v_siam)
    returning id into v_session;

    -- Kenza attends 2 of 4 -> 50.00 %, which is below the 75 % threshold
    if v_i <= 2 then
      insert into public.attendance (session_id, student_id, status, method, marked_by)
      values (v_session, v_kenza, 'present', 'manual', v_siam)
      on conflict do nothing;
    end if;

    insert into public.attendance (session_id, student_id, status, method, marked_by)
    values (v_session, v_fahim, 'present', 'manual', v_siam)
    on conflict do nothing;

    -- Akib is late 3 of 4 -> 75.00 %, exactly on the line: a boundary case,
    -- because 75 % is NOT below the threshold
    if v_i <= 3 then
      insert into public.attendance (session_id, student_id, status, method, marked_by)
      values (v_session, v_akib, 'late', 'manual', v_siam)
      on conflict do nothing;
    end if;
  end loop;

  -- 5. no pre-opened session -------------------------------------------
  -- A session seeded as 'open' has a code that expired two minutes after the
  -- seed ran, and the console refuses to open a new one while any session is
  -- open: the demonstration could not start a session at all. The live code is
  -- generated in the teacher's browser when they press "Open session", so the
  -- seed leaves this out. Four closed lectures still give the 50 / 100 / 75 %
  -- baselines.

  -- 6. a notice with one read receipt -----------------------------------
  insert into public.notices (class_id, author_id, title, body, is_pinned)
  values (v_class, v_siam,
          'Assignment 2 deadline moved',
          'The deadline for Assignment 2 has moved to 20 December. Submission is on the '
          || 'course portal. Late submissions lose 10 % per day.',
          true)
  returning id into v_s_notice;

  insert into public.notice_reads (notice_id, student_id)
  values (v_s_notice, v_fahim)
  on conflict do nothing;

  -- 7. one pending leave request ----------------------------------------
  insert into public.leave_requests (student_id, class_id, type, from_date, to_date, reason, status)
  values (v_kenza, v_class, 'medical',
          current_date + 2, current_date + 4,
          'Hospital appointment, medical certificate attached.',
          'pending')
  returning id into v_leave;

  raise notice 'Seeded class % with sessions for 3 students. Leave request % pending.',
               v_class, v_leave;
end $$;

-- ---------------------------------------------------------------------
--  CHECK THE RESULT
-- ---------------------------------------------------------------------
-- Expect Kenza at 50.00 % (below_threshold = true),
--        Fahim at 100.00 %,
--        Akib  at 75.00 % (below_threshold = false - exactly on the line).
select p.full_name,
       p.student_no,
       st.sessions_held,
       st.sessions_attended,
       st.percentage,
       st.below_threshold
from public.attendance_stats st
join public.profiles p on p.id = st.student_id
order by p.full_name;
