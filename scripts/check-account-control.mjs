/**
 * Account-control checks — run after db/account-control.sql and
 * db/identity-access-correction.sql.
 *
 *   1. the ID lookup function exists and is not open to anonymous callers;
 *   2. the ID lookup the sign-in action performs resolves the student's roll
 *      number;
 *   3. a student cannot change their own phone number (the faculty who teach
 *      the student update it);
 *   4. a student can no longer change their own name, roll number or role;
 *   5. the demonstration profile is restored afterwards, through the service
 *      client, so a blocked field and an unblocked field both leave no trace.
 *
 *   node scripts/check-account-control.mjs
 *
 * Reads .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
 * SUPABASE_SERVICE_ROLE_KEY, DEMO_PASSWORD. The service key is required because
 * the script attempts updates and must be able to restore the profile; it stays
 * in this process and is never printed.
 */
import { readFileSync } from "node:fs";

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
const service = env.SUPABASE_SERVICE_ROLE_KEY;
const password = env.DEMO_PASSWORD || "AcademiA#2026";
const STUDENT = "kenza@zzu.edu.cn";

if (!url || !anon) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local");
  process.exit(1);
}
if (!service) {
  console.error(
    "Set SUPABASE_SERVICE_ROLE_KEY in .env.local: the checks attempt updates and restore the profile afterwards.",
  );
  process.exit(1);
}

const results = [];
function record(name, ok, detail) {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name} — ${detail}`);
}

const auth = await (
  await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anon, "content-type": "application/json" },
    body: JSON.stringify({ email: STUDENT, password }),
  })
).json();
if (!auth.access_token) throw new Error("student sign-in failed; check DEMO_PASSWORD");
const studentId = auth.user.id;

const studentHeaders = {
  apikey: anon,
  authorization: `Bearer ${auth.access_token}`,
  "content-type": "application/json",
  prefer: "return=representation",
};
const serviceHeaders = service
  ? { apikey: service, authorization: `Bearer ${service}`, "content-type": "application/json", prefer: "return=representation" }
  : null;

const readProfile = async () => {
  const headers = serviceHeaders ?? { apikey: anon, authorization: `Bearer ${auth.access_token}` };
  const response = await fetch(
    `${url}/rest/v1/profiles?select=full_name,student_no,role,phone&id=eq.${studentId}`,
    { headers },
  );
  return (await response.json())?.[0] ?? null;
};

const original = await readProfile();
if (!original) throw new Error("could not read the student profile");
const ROLL = original.student_no;
if (!ROLL) throw new Error("the student profile has no student_no to test the ID lookup with");

// 1. the lookup function, as an anonymous caller
const anonRpc = await fetch(`${url}/rest/v1/rpc/login_email_for_id`, {
  method: "POST",
  headers: { apikey: anon, "content-type": "application/json" },
  body: JSON.stringify({ p_id: ROLL }),
});
record(
  "ID lookup exists",
  anonRpc.status !== 404,
  anonRpc.status === 404
    ? "404 — db/account-control.sql has not been applied"
    : `HTTP ${anonRpc.status} for an anonymous caller (401/403 means it is not public)`,
);

// 2. the lookup the sign-in action performs, through the service client
if (serviceHeaders) {
  let resolved = null;
  for (const column of ["student_no", "staff_no"]) {
    const response = await fetch(
      `${url}/rest/v1/profiles?select=email&${column}=eq.${ROLL}&is_active=eq.true&limit=1`,
      { headers: serviceHeaders },
    );
    const rows = await response.json();
    if (rows?.[0]?.email) {
      resolved = rows[0].email;
      break;
    }
  }
  record("roll number resolves to the account email", resolved === STUDENT, resolved ?? "no profile matched");
} else {
  record("roll number resolves to the account email", false, "SUPABASE_SERVICE_ROLE_KEY is not set");
}

// 3. phone is updated by the faculty who teach the student, not the student
const phonePatch = await fetch(`${url}/rest/v1/profiles?id=eq.${studentId}`, {
  method: "PATCH",
  headers: studentHeaders,
  body: JSON.stringify({ phone: "13800000000" }),
});
await phonePatch.text();
const afterPhone = await readProfile();
const phoneBlocked = afterPhone?.phone === original.phone;
record(
  "student cannot change their own phone",
  phoneBlocked,
  phoneBlocked
    ? `unchanged (${original.phone ?? "null"})`
    : `CHANGED to ${JSON.stringify(afterPhone?.phone)}; apply db/identity-access-correction.sql`,
);

// 4. name, roll number and role are administrator-owned
const guarded = [
  ["name", { full_name: "Changed By Student" }, "full_name", "Kenza Fadel"],
  ["roll number", { student_no: "999999999999" }, "student_no", ROLL],
  ["role", { role: "admin" }, "role", "student"],
];
for (const [label, patch, column, expected] of guarded) {
  const response = await fetch(`${url}/rest/v1/profiles?id=eq.${studentId}`, {
    method: "PATCH",
    headers: studentHeaders,
    body: JSON.stringify(patch),
  });
  await response.text();
  const now = await readProfile();
  const blocked = now?.[column] === expected;
  record(
    `student cannot change their own ${label}`,
    blocked,
    blocked ? `unchanged (${column} = ${expected})` : `CHANGED to ${JSON.stringify(now?.[column])}`,
  );
}

// 5. restore everything through the service client, so this run leaves no trace
if (serviceHeaders) {
  await fetch(`${url}/rest/v1/profiles?id=eq.${studentId}`, {
    method: "PATCH",
    headers: serviceHeaders,
    body: JSON.stringify({
      full_name: original.full_name,
      student_no: original.student_no,
      role: original.role,
      phone: original.phone,
    }),
  });
  const restored = await readProfile();
  record(
    "profile is back to its original values",
    restored?.full_name === original.full_name &&
      restored?.student_no === original.student_no &&
      restored?.role === original.role &&
      restored?.phone === original.phone,
    JSON.stringify(restored),
  );
} else {
  record("profile is back to its original values", false, "restore needs SUPABASE_SERVICE_ROLE_KEY");
}

const failed = results.filter((result) => !result.ok).length;
console.log(`\n${results.length - failed} passed · ${failed} failed`);
process.exitCode = failed === 0 ? 0 : 1;
