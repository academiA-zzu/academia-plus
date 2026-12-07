/**
 * Seed the ZZU Software Engineering programme into course_plan, and put the
 * students of SE-2024-01 on that programme.
 *
 * Run:  npx tsx db/seed-zzu-course-plan.ts
 *
 * Data comes from lib/zzu-data.ts, so the bundled fallback and the database
 * can never drift apart. Safe to run twice: rows upsert on the table's own
 * unique key. No marks or grades are written anywhere.
 */
import { readFileSync } from "node:fs";
import { coursePlanCredits, zzuCoursePlan } from "../lib/zzu-data";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    }),
);

const url = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) throw new Error("Supabase env vars are missing");

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

async function main() {
  const rows = zzuCoursePlan.courses.map((course) => ({
    university: zzuCoursePlan.university,
    department: zzuCoursePlan.department,
    semester: String(course.semester),
    course_code: course.code,
    course_name: course.name,
    credit: course.credit,
  }));

  const insert = await fetch(
    `${url}/rest/v1/course_plan?on_conflict=university,department,semester,course_code`,
    {
      method: "POST",
      headers: {
        ...headers,
        Prefer: "resolution=merge-duplicates,return=minimal",
      },
      body: JSON.stringify(rows),
    },
  );
  if (!insert.ok)
    throw new Error(`course_plan: ${insert.status} ${await insert.text()}`);
  console.log(
    `course_plan: ${rows.length} courses, ${coursePlanCredits(rows)} credits`,
  );

  // The plan is matched on profiles.department, which was empty until now.
  const students = ["kenza@zzu.edu.cn", "fahim@zzu.edu.cn", "akib@zzu.edu.cn"];
  const update = await fetch(
    `${url}/rest/v1/profiles?university=eq.${encodeURIComponent(zzuCoursePlan.university)}&email=in.(${students.join(",")})`,
    {
      method: "PATCH",
      headers: { ...headers, Prefer: "return=representation" },
      body: JSON.stringify({ department: zzuCoursePlan.department }),
    },
  );
  if (!update.ok)
    throw new Error(`profiles: ${update.status} ${await update.text()}`);
  const updated = (await update.json()) as {
    email: string;
    department: string;
  }[];
  console.log(
    "profiles on the programme:",
    updated.map((p) => p.email).join(", "),
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
