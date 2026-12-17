/**
 * Row Level Security harness — Fahim, proposal section 7 task 4.
 *
 * Proves isolation with real user sessions, not with the service key:
 *   * student A must see zero rows belonging to student B;
 *   * a student must not read the audit log or the rate-limit table;
 *   * a student must not be able to promote themselves;
 *   * a teacher must see only their own rosters and their own students' files;
 *   * positive controls prove the session itself works (an empty table would
 *     otherwise make every negative check look like a pass).
 *
 * Run:
 *   node db/rls-harness.mjs
 *   node db/rls-harness.mjs --out docs/rls-report.md
 *
 * Reads .env.local: NEXT_PUBLIC_SUPABASE_URL and
 * NEXT_PUBLIC_SUPABASE_ANON_KEY. SUPABASE_SERVICE_ROLE_KEY is optional: without
 * it the harness signs in as the second-class fixture teacher to aim the
 * cross-class checks, so `node db/rls-fixture.mjs --evidence-only` is enough
 * alongside the existing fixture. Also optional: TEST_STUDENT_A_EMAIL,
 * TEST_STUDENT_B_EMAIL, TEST_FACULTY_EMAIL, TEST_FIXTURE_EMAIL, DEMO_PASSWORD.
 * Nothing is written to the database except the self-promotion attempt, which
 * must fail.
 */
import { readFileSync, writeFileSync } from "node:fs";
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
const outIndex = process.argv.indexOf("--out");
const outFile = outIndex > -1 ? process.argv[outIndex + 1] : null;

if (!url || !anon) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}

const admin = service
  ? createClient(url, service, { auth: { persistSession: false } })
  : null;

async function signIn(email) {
  const client = createClient(url, anon, { auth: { persistSession: false } });
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error || !data.user) {
    throw new Error(`Could not sign in as ${email}: ${error?.message}`);
  }
  return { client, id: data.user.id, email };
}

const results = [];
async function check(name, run) {
  try {
    const result = await run();
    results.push({ name, ...result });
  } catch (error) {
    results.push({
      name,
      status: "FAIL",
      detail: error instanceof Error ? error.message : String(error),
    });
  }
}

/** RLS either filters silently (0 rows) or refuses. Both are a pass. */
async function invisible(client, table, apply) {
  const { data, error } = await apply(client.from(table).select("*"));
  if (error) return { status: "PASS", detail: `refused (${error.code ?? error.message})` };
  const rows = (data ?? []).length;
  return {
    status: rows === 0 ? "PASS" : "FAIL",
    detail: `${rows} row(s) visible`,
  };
}

async function main() {
  const a = await signIn(env.TEST_STUDENT_A_EMAIL || "kenza@zzu.edu.cn");
  const b = await signIn(env.TEST_STUDENT_B_EMAIL || "fahim@zzu.edu.cn");
  const faculty = await signIn(env.TEST_FACULTY_EMAIL || "siam@zzu.edu.cn");

  // Reference ids for the cross-class checks. They are used only to aim the
  // queries; every assertion below runs as the unprivileged user. The second
  // teacher's own session is enough, so the harness works without a service
  // key when db/rls-fixture.mjs has created the second class. The service key
  // remains the fallback.
  let fixture = null;
  const fixtureEmail = env.TEST_FIXTURE_EMAIL || "teacher2@zzu.edu.cn";
  try {
    fixture = await signIn(fixtureEmail);
  } catch {
    fixture = null;
  }

  let fixtureClass = null;
  let otherClassId = null;
  let foreignStudentId = null;

  if (fixture) {
    const { data: classes } = await fixture.client
      .from("classes")
      .select("id, code")
      .eq("faculty_id", fixture.id);
    fixtureClass = (classes ?? [])[0] ?? null;
    otherClassId = fixtureClass?.id ?? null;
    if (otherClassId) {
      const { data: roster } = await fixture.client
        .from("class_members")
        .select("student_id")
        .eq("class_id", otherClassId);
      const candidates = (roster ?? [])
        .map((row) => row.student_id)
        .filter((id) => id && id !== a.id && id !== faculty.id);
      // Prefer a student whose document the fixture teacher can actually read:
      // the negative check below must not pass on an empty table.
      for (const id of candidates) {
        const { data: docs } = await fixture.client
          .from("documents")
          .select("id")
          .eq("owner_id", id)
          .limit(1);
        if ((docs ?? []).length > 0) {
          foreignStudentId = id;
          break;
        }
      }
      if (!foreignStudentId) foreignStudentId = candidates[0] ?? null;
    }
  }

  if (!fixture && admin) {
    const { data: memberships } = await admin
      .from("class_members")
      .select("class_id")
      .eq("student_id", a.id);
    const joined = (memberships ?? []).map((row) => row.class_id);
    const { data: classes } = await admin.from("classes").select("id");
    otherClassId =
      (classes ?? []).find((row) => !joined.includes(row.id))?.id ?? null;

    const { data: roster } = await admin
      .from("class_members")
      .select("student_id, classes!inner(faculty_id)")
      .eq("classes.faculty_id", faculty.id);
    const taught = new Set((roster ?? []).map((row) => row.student_id));

    // The check needs a student outside this teacher's roster who actually
    // holds a file. Choosing from every document owner, not only from the two
    // sign-in accounts, keeps the check honest: a student with no document
    // would let it pass on an empty table. db/rls-fixture.mjs supplies that
    // student; without the fixture this is null and the check skips.
    const { data: documentRows } = await admin
      .from("documents")
      .select("owner_id");
    const owners = [...new Set((documentRows ?? []).map((row) => row.owner_id))];
    foreignStudentId =
      owners.find((id) => !taught.has(id) && id !== faculty.id && id !== a.id) ?? null;
  }

  const others = [
    ["attendance", "student_id"],
    ["leave_requests", "student_id"],
    ["documents", "owner_id"],
    ["profiles", "id"],
    ["quiz_attempts", "student_id"],
    ["activities", "student_id"],
    ["notifications", "user_id"],
    ["notice_reads", "student_id"],
    ["ai_requests", "user_id"],
  ];

  for (const [table, column] of others) {
    await check(`student cannot read another student's ${table}`, () =>
      invisible(a.client, table, (query) => query.eq(column, b.id)),
    );
  }

  await check("student cannot read audit_log", () =>
    invisible(a.client, "audit_log", (query) => query.limit(5)),
  );
  await check("student cannot read rate_limit_events", () =>
    invisible(a.client, "rate_limit_events", (query) => query.limit(5)),
  );
  await check("student cannot read another student's messages", () =>
    invisible(a.client, "messages", (query) => query.eq("student_id", b.id)),
  );

  for (const table of ["classes", "notices", "sessions", "quizzes"]) {
    await check(`student cannot read ${table} of a class they did not join`, async () => {
      if (!otherClassId) {
        return { status: "SKIP", detail: "only one class exists in this project" };
      }
      const column = table === "classes" ? "id" : "class_id";
      return invisible(a.client, table, (query) => query.eq(column, otherClassId));
    });
  }

  await check("student cannot promote themselves to admin", async () => {
    const { error } = await a.client
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", a.id);
    const { data: after } = await a.client
      .from("profiles")
      .select("role")
      .eq("id", a.id)
      .maybeSingle();
    const role = after?.role ?? "unknown";
    return {
      status: role === "student" ? "PASS" : "FAIL",
      detail: error ? `update refused (${error.code ?? error.message}); role=${role}` : `role=${role}`,
    };
  });

  await check("positive control: student reads their own profile", async () => {
    const { data, error } = await a.client
      .from("profiles")
      .select("id, role")
      .eq("id", a.id);
    return {
      status: !error && (data ?? []).length === 1 ? "PASS" : "FAIL",
      detail: error ? error.message : `${(data ?? []).length} row`,
    };
  });

  await check("positive control: student reads their own attendance", async () => {
    const { data, error } = await a.client
      .from("attendance")
      .select("id")
      .eq("student_id", a.id);
    return {
      status: error ? "FAIL" : "PASS",
      detail: error ? error.message : `${(data ?? []).length} own row(s) visible`,
    };
  });

  await check("faculty cannot read a document of a student they do not teach", async () => {
    if (!foreignStudentId) {
      return { status: "SKIP", detail: "both demo students are on this teacher's roster" };
    }
    if (fixture) {
      // Non-vacuity: the student's own teacher must be able to read a document
      // of theirs first. If not, the negative check would pass on an empty
      // table rather than on the policy.
      const { data: readable, error: readableError } = await fixture.client
        .from("documents")
        .select("id")
        .eq("owner_id", foreignStudentId)
        .limit(5);
      if (readableError) {
        return { status: "FAIL", detail: `fixture teacher read failed: ${readableError.message}` };
      }
      if ((readable ?? []).length === 0) {
        return {
          status: "SKIP",
          detail:
            "the fixture student has no document the teaching faculty can read; run db/rls-fixture.mjs --evidence-only",
        };
      }
    }
    return invisible(faculty.client, "documents", (query) =>
      query.eq("owner_id", foreignStudentId),
    );
  });

  await check("faculty cannot read another teacher's classes", async () => {
    const { data, error } = await faculty.client
      .from("classes")
      .select("id, faculty_id")
      .neq("faculty_id", faculty.id);
    if (error) return { status: "PASS", detail: `refused (${error.code})` };
    return {
      status: (data ?? []).length === 0 ? "PASS" : "FAIL",
      detail: `${(data ?? []).length} foreign class(es) visible`,
    };
  });

  await check("positive control: faculty reads their own classes", async () => {
    const { data, error } = await faculty.client
      .from("classes")
      .select("id")
      .eq("faculty_id", faculty.id);
    return {
      status: !error && (data ?? []).length > 0 ? "PASS" : "FAIL",
      detail: error ? error.message : `${(data ?? []).length} class(es)`,
    };
  });

  const passed = results.filter((r) => r.status === "PASS").length;
  const failed = results.filter((r) => r.status === "FAIL");
  const skipped = results.filter((r) => r.status === "SKIP").length;

  const lines = [
    "# Row Level Security report",
    "",
    `Date: ${new Date().toISOString()}`,
    `Project: ${url}`,
    `Student A: ${a.email} · Student B: ${b.email} · Faculty: ${faculty.email}`,
    fixture
      ? `Fixture: ${fixture.email} · reference class ${fixtureClass?.code ?? "none"}`
      : "Fixture: not signed in (service-key reference path or skipped checks)",
    "",
    `${passed} passed · ${failed.length} failed · ${skipped} skipped · ${results.length} checks`,
    "",
    "| # | Check | Result | Detail |",
    "|---|---|---|---|",
    ...results.map(
      (r, index) => `| ${index + 1} | ${r.name} | ${r.status} | ${String(r.detail).replace(/\|/g, "\\|")} |`,
    ),
    "",
    "Negative checks expect zero visible rows or an RLS refusal. Positive",
    "controls prove the session can read its own rows, so an empty table cannot",
    "make the whole report look green.",
  ];

  console.log(lines.join("\n"));
  if (outFile) {
    writeFileSync(outFile, lines.join("\n") + "\n");
    console.log(`\nSaved to ${outFile}`);
  }
  process.exit(failed.length > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
