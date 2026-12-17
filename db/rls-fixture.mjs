/**
 * RLS fixture — the second class the isolation checks need.
 *
 * The harness has five checks that cannot run on a single-class project: a
 * student must not read the notices, sessions, quizzes or class row of a class
 * they did not join, and a teacher must not read a file belonging to a student
 * who is not on their roster. With one class and one roster, four of those
 * checks skip and the fifth passes on an empty table.
 *
 * This script creates the missing shape, and nothing else:
 *
 *   teacher2@zzu.edu.cn    a second teacher, so "another teacher's classes"
 *                          is a real comparison
 *   student3@zzu.edu.cn    a student in the second class only, with one
 *                          document, so "a student they do not teach" is real
 *   SE-2024-02             one class owned by the second teacher, holding one
 *                          notice, one session and one quiz
 *
 * The data is deliberately obvious demo data: no real name, no real identity
 * number, no attendance. The team's own class, roster and percentages are not
 * touched.
 *
 *   node db/rls-fixture.mjs            # create (safe to run twice)
 *   node db/rls-fixture.mjs --remove   # delete it again
 *
 * Reads .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 * Run db/schema.sql policies before this: nothing here needs a new migration.
 */
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = env.SUPABASE_SERVICE_ROLE_KEY;
const password = env.DEMO_PASSWORD || "AcademiA#2026";
const EVIDENCE_ONLY = process.argv.includes("--evidence-only");

if (!url || (!service && !EVIDENCE_ONLY)) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
if (EVIDENCE_ONLY && !anon) {
  console.error("Set NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}

const admin = service ? createClient(url, service, { auth: { persistSession: false } }) : null;

const CLASS_CODE = "SE-2024-02";
const TEACHER = {
  email: "teacher2@zzu.edu.cn",
  full_name: "Demo Teacher Two",
  staff_no: "ZZU-SE-002",
  role: "faculty",
};
const STUDENT = {
  email: "student3@zzu.edu.cn",
  full_name: "Demo Student Three",
  student_no: "202480090193",
  role: "student",
};

/** Finds the profile for an address, creating the auth user when needed. */
async function ensureUser(person) {
  const { data: existing, error: readError } = await admin
    .from("profiles")
    .select("id, email")
    .eq("email", person.email)
    .maybeSingle();
  if (readError) throw new Error(`profile lookup failed: ${readError.message}`);
  if (existing) return existing.id;

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: person.email,
    password,
    email_confirm: true,
    user_metadata: {
      full_name: person.full_name,
      role: person.role,
      student_no: person.student_no ?? null,
    },
  });
  if (createError) throw new Error(`createUser ${person.email}: ${createError.message}`);

  // The trigger on auth.users writes the profile row; wait for it rather than
  // inserting a second one behind its back.
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const { data } = await admin
      .from("profiles")
      .select("id")
      .eq("id", created.user.id)
      .maybeSingle();
    if (data) {
      if (person.staff_no) {
        await admin.from("profiles").update({ staff_no: person.staff_no }).eq("id", data.id);
      }
      return data.id;
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`profile row for ${person.email} was not created by the trigger`);
}

/**
 * Ensures the fixture student has one leave-evidence document that the teaching
 * teacher can read. Without it the "faculty cannot read a document of a student
 * they do not teach" check sees zero rows for every teacher — including the
 * student's own teacher — and would pass without proving anything.
 *
 * Uses the fixture student's own session, so it needs no service key:
 *   node db/rls-fixture.mjs --evidence-only
 * Safe to run twice; the create run calls it too.
 */
async function ensureEvidence() {
  if (!anon) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is missing from .env.local");
  const student = createClient(url, anon, { auth: { persistSession: false } });
  const { data: auth, error: loginError } = await student.auth.signInWithPassword({
    email: STUDENT.email,
    password,
  });
  if (loginError || !auth.user) {
    throw new Error(`student3 sign-in failed: ${loginError?.message ?? "no user"}`);
  }
  const studentId = auth.user.id;

  const { data: classRow, error: classError } = await student
    .from("classes")
    .select("id")
    .eq("code", CLASS_CODE)
    .maybeSingle();
  if (classError) throw new Error(`class lookup: ${classError.message}`);
  if (!classRow) throw new Error(`class ${CLASS_CODE} is missing; run node db/rls-fixture.mjs first`);

  const REASON = "RLS fixture evidence — a document the teaching faculty can read";
  const { data: existing, error: readError } = await student
    .from("leave_requests")
    .select("id")
    .eq("student_id", studentId)
    .eq("reason", REASON);
  if (readError) throw new Error(`leave request lookup: ${readError.message}`);

  let leaveId = existing?.[0]?.id;
  if (!leaveId) {
    const { data, error } = await student
      .from("leave_requests")
      .insert({
        student_id: studentId,
        class_id: classRow.id,
        type: "medical",
        from_date: "2026-12-08",
        to_date: "2026-12-08",
        reason: REASON,
        status: "pending",
      })
      .select("id")
      .single();
    if (error) throw new Error(`leave request insert: ${error.message}`);
    leaveId = data.id;
    console.log(`created fixture leave request ${leaveId}`);
  }

  const { data: docs, error: docReadError } = await student
    .from("documents")
    .select("id")
    .eq("leave_request_id", leaveId);
  if (docReadError) throw new Error(`document lookup: ${docReadError.message}`);

  if (!docs?.length) {
    const { error } = await student.from("documents").insert({
      owner_id: studentId,
      leave_request_id: leaveId,
      file_path: "fixture/rls-leave-placeholder.txt",
      file_name: "Fixture leave evidence — RLS harness only",
      mime_type: "text/plain",
      size_bytes: 0,
      ai_status: "extracted",
      ai_extract: { type: "leave_evidence" },
    });
    if (error) throw new Error(`leave evidence insert: ${error.message}`);
    console.log("created fixture leave evidence document");
  } else {
    console.log(`fixture leave evidence already present (${docs[0].id})`);
  }
  console.log(`student3=${studentId} class=${classRow.id} leave=${leaveId}`);
}

async function remove() {
  const { data: klass } = await admin
    .from("classes")
    .select("id")
    .eq("code", CLASS_CODE)
    .maybeSingle();
  if (klass) {
    await admin.from("classes").delete().eq("id", klass.id); // cascades members, notices, sessions, quizzes
    console.log(`deleted class ${CLASS_CODE}`);
  }

  for (const person of [STUDENT, TEACHER]) {
    const { data: profile } = await admin
      .from("profiles")
      .select("id")
      .eq("email", person.email)
      .maybeSingle();
    if (!profile) {
      console.log(`${person.email}: not present`);
      continue;
    }
    await admin.from("documents").delete().eq("owner_id", profile.id);
    await admin.from("profiles").delete().eq("id", profile.id);
    const { error } = await admin.auth.admin.deleteUser(profile.id);
    console.log(`${person.email}: ${error ? `auth delete failed (${error.message})` : "removed"}`);
  }
}

async function create() {
  const teacherId = await ensureUser(TEACHER);
  const studentId = await ensureUser(STUDENT);

  const { data: existingClass } = await admin
    .from("classes")
    .select("id")
    .eq("code", CLASS_CODE)
    .maybeSingle();

  let classId = existingClass?.id ?? null;
  if (!classId) {
    const { data, error } = await admin
      .from("classes")
      .insert({
        code: CLASS_CODE,
        name: "Software Engineering 2024 Batch 2",
        department: "School of Computer and Artificial Intelligence",
        semester: "2026-Fall",
        faculty_id: teacherId,
        is_active: true,
      })
      .select("id")
      .single();
    if (error) throw new Error(`class insert: ${error.message}`);
    classId = data.id;
    console.log(`created class ${CLASS_CODE}`);
  } else {
    console.log(`class ${CLASS_CODE} already exists`);
  }

  // Membership: the fixture student joins only the second class, so every
  // cross-class read the harness attempts is a genuine attempt.
  const { error: memberError } = await admin
    .from("class_members")
    .upsert(
      { class_id: classId, student_id: studentId },
      { onConflict: "class_id,student_id", ignoreDuplicates: true },
    );
  if (memberError) throw new Error(`member insert: ${memberError.message}`);

  const { count: noticeCount } = await admin
    .from("notices")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId);
  if (!noticeCount) {
    const { error } = await admin.from("notices").insert({
      class_id: classId,
      author_id: teacherId,
      title: "Lab 4: risk register due 18 December",
      body:
        "This is the second-class fixture used by the RLS harness. It exists so "
        + "the isolation checks compare two real classes instead of skipping.",
      is_pinned: false,
    });
    if (error) throw new Error(`notice insert: ${error.message}`);
  }

  const { count: sessionCount } = await admin
    .from("sessions")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId);
  if (!sessionCount) {
    const { error } = await admin.from("sessions").insert({
      class_id: classId,
      topic: "SRE — incident response (fixture row, not a real class)",
      session_date: "2026-12-08",
      status: "scheduled",
      created_by: teacherId,
    });
    if (error) throw new Error(`session insert: ${error.message}`);
  }

  const { count: quizCount } = await admin
    .from("quizzes")
    .select("id", { count: "exact", head: true })
    .eq("class_id", classId);
  if (!quizCount) {
    const { error } = await admin.from("quizzes").insert({
      class_id: classId,
      title: "Fixture quiz — RLS harness only",
      description: "Never opened to a student; it exists so a cross-class read is a real read.",
      status: "draft",
      total_marks: 10,
      created_by: teacherId,
    });
    if (error) throw new Error(`quiz insert: ${error.message}`);
  }

  // One document for the student outside the teacher's roster. The path points
  // at no storage object on purpose: the check reads the table, not the file.
  const { count: docCount } = await admin
    .from("documents")
    .select("id", { count: "exact", head: true })
    .eq("owner_id", studentId);
  if (!docCount) {
    const { error } = await admin.from("documents").insert({
      owner_id: studentId,
      file_path: "fixture/rls-placeholder.txt",
      file_name: "Fixture document — placeholder, not a real identity record",
      mime_type: "text/plain",
      size_bytes: 0,
      ai_status: "pending",
    });
    if (error) throw new Error(`document insert: ${error.message}`);
  }

  const summary = await Promise.all(
    ["notices", "sessions", "quizzes"].map(async (table) => {
      const { count } = await admin
        .from(table)
        .select("id", { count: "exact", head: true })
        .eq("class_id", classId);
      return `${table}=${count ?? 0}`;
    }),
  );

  console.log(`teacher2=${teacherId} student3=${studentId} class=${classId}`);
  console.log(`class contents: ${summary.join(" ")}`);
  await ensureEvidence();
  console.log("Run: node db/rls-harness.mjs --out docs/rls-report.md");
}

const mode = process.argv.includes("--remove")
  ? remove
  : EVIDENCE_ONLY
    ? ensureEvidence
    : create;
mode().catch((error) => {
  console.error(error);
  process.exit(1);
});
