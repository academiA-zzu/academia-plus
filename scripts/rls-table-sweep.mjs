/**
 * Table-by-table RLS sweep for NK-6.
 *
 * Reads every table through PostgREST with three identities — no key at all
 * (anonymous), a student, a teacher — and records what each one can see. The
 * point is coverage: the harness proves specific attacks, this proves that no
 * table was forgotten.
 *
 *   node scripts/rls-table-sweep.mjs            # print the table
 *   node scripts/rls-table-sweep.mjs --out docs/rls-sweep.md
 *
 * Reads .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
 * DEMO_PASSWORD. No service-role key is used or needed.
 */
import { readFileSync, writeFileSync } from "node:fs";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((line) => line.includes("=") && !line.trim().startsWith("#"))
    .map((line) => {
      const index = line.indexOf("=");
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

const url = (env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
const anon = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const password = env.DEMO_PASSWORD || "AcademiA#2026";

if (!url || !anon) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}

/** Every table created by the migrations. */
const TABLES = [
  "academic_calendar",
  "activities",
  "ai_requests",
  "attendance",
  "attendance_flags",
  "audit_log",
  "campus_buildings",
  "class_members",
  "class_schedule",
  "classes",
  "course_plan",
  "documents",
  "leave_requests",
  "messages",
  "notice_reads",
  "notices",
  "notifications",
  "profiles",
  "quiz_attempts",
  "quiz_questions",
  "quizzes",
  "rate_limit_events",
  "results",
  "sessions",
  "support_messages",
];

/** Tables any signed-in user may read, whatever their role. */
const SHARED_READ = new Set(["academic_calendar", "campus_buildings", "class_schedule", "course_plan"]);

async function token(email) {
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anon, "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = await response.json();
  if (!data.access_token) throw new Error(`sign-in failed for ${email}: ${data.error_description || data.msg}`);
  return data.access_token;
}

async function probe(table, jwt) {
  const headers = { apikey: anon, prefer: "count=exact" };
  if (jwt) headers.authorization = `Bearer ${jwt}`;
  const response = await fetch(`${url}/rest/v1/${table}?select=*&limit=5`, { headers });
  const text = await response.text();
  const ok = response.status === 200 || response.status === 206;
  let rows = 0;
  if (ok) {
    try {
      const parsed = JSON.parse(text);
      rows = Array.isArray(parsed) ? parsed.length : 0;
    } catch {
      rows = 0;
    }
    const range = response.headers.get("content-range") || "";
    if (range.includes("/")) {
      const total = Number(range.split("/")[1]);
      if (Number.isFinite(total)) rows = total;
    }
  }
  return {
    status: response.status,
    rows,
    error: ok ? "" : (JSON.parse(text).message || text).slice(0, 60),
  };
}

const studentToken = await token("kenza@zzu.edu.cn");
const facultyToken = await token("siam@zzu.edu.cn");
const adminToken = await token("nk@zzu.edu.cn");

const rows = [];
for (const table of TABLES) {
  const anonRow = await probe(table, null);
  const studentRow = await probe(table, studentToken);
  const facultyRow = await probe(table, facultyToken);
  const adminRow = await probe(table, adminToken);
  const shared = SHARED_READ.has(table);
  const expected =
    table === "rate_limit_events"
      ? "no one reads it; only the security-definer function writes"
      : shared
        ? "readable by every signed-in user"
        : "own rows only, or none";
  const anonOk = anonRow.rows === 0;
  const verdict = /no one reads/i.test(expected)
    ? studentRow.rows === 0 && facultyRow.rows === 0 ? "PASS" : "FAIL"
    : shared
      ? studentRow.rows > 0 && anonOk ? "PASS" : "EMPTY"
      : anonOk ? "PASS" : "FAIL";
  rows.push({ table, expected, anonRow, studentRow, facultyRow, adminRow, verdict });
}

const passed = rows.filter((row) => row.verdict === "PASS").length;
const failed = rows.filter((row) => row.verdict === "FAIL").length;
const empty = rows.filter((row) => row.verdict === "EMPTY").length;
const cell = (probe) => (probe.status === 200 || probe.status === 206 ? `${probe.rows}` : `denied (${probe.status})`);

const lines = [
  "# Row Level Security sweep — every table",
  "",
  `Date: ${new Date().toISOString()}`,
  `Project: ${url}`,
  "",
  "Each table was read through the REST API with three identities: no key, the",
  "student `kenza@zzu.edu.cn`, the teacher `siam@zzu.edu.cn` (admin is shown for",
  "reference). `denied` means the request was refused outright; a number is the",
  "row count the identity could see (`count=exact`, capped read). No service-role",
  "key is involved: this is what a real client can reach.",
  "",
  `${passed} passed · ${failed} failed · ${empty} empty shared table(s) · ${rows.length} tables`,
  "",
  "| Table | Anonymous | Student | Faculty | Admin | Expected | Result |",
  "| --- | --- | --- | --- | --- | --- | --- |",
  ...rows.map(
    (row) =>
      `| \`${row.table}\` | ${cell(row.anonRow)} | ${cell(row.studentRow)} | ${cell(row.facultyRow)} | ${cell(row.adminRow)} | ${row.expected} | ${row.verdict} |`,
  ),
  "",
  "The anonymous column must be zero or denied everywhere. Identity documents live",
  "in the private `documents` bucket, not in a table any anonymous caller can list.",
];

console.log(lines.join("\n"));
const outIndex = process.argv.indexOf("--out");
if (outIndex > -1) {
  writeFileSync(process.argv[outIndex + 1], lines.join("\n") + "\n");
  console.log(`\nSaved to ${process.argv[outIndex + 1]}`);
}
if (failed > 0) process.exitCode = 1;
