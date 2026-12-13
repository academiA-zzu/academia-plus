/**
 * Seeds identity records (phone, passport, visa, residence permit) for any
 * student listed in db/identity-data.local.json.
 *
 * Why a local JSON file: the repository is public, so real passport numbers,
 * visa numbers and phone numbers must never be committed. The example file
 * shows the shape; the real file is gitignored.
 *
 *   Copy-Item db/identity-data.example.json db/identity-data.local.json
 *   # fill in the real values, then:
 *   npx tsx db/seed-student-documents.ts
 *
 * Safe to run twice: identity rows (leave_request_id null) for the listed
 * students are replaced. Leave evidence and other students are untouched.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

type SeedDocument = {
  type: "passport" | "visa" | "residence_permit" | "other";
  file_name: string;
  [key: string]: unknown;
};

type SeedStudent = {
  email: string;
  phone?: string;
  student_no?: string;
  documents: SeedDocument[];
};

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
const key = env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  throw new Error(
    "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be in .env.local",
  );
}

const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};

const file = resolve("db/identity-data.local.json");
const raw = readFileSync(file, "utf8");
if (/REPLACE_|FILL_/.test(raw)) {
  throw new Error(
    "db/identity-data.local.json still contains FILL_/REPLACE_ placeholders. Fill every field from the real documents first; nothing is invented here.",
  );
}
const payload = JSON.parse(raw) as {
  source: string;
  students: SeedStudent[];
};

async function seed(student: SeedStudent) {
  const profileRes = await fetch(
    `${url}/rest/v1/profiles?select=id&email=eq.${encodeURIComponent(student.email.toLowerCase())}`,
    { headers },
  );
  const [profile] = (await profileRes.json()) as { id: string }[];
  if (!profile) throw new Error(`${student.email} was not found`);

  const patch: Record<string, string> = {};
  if (student.phone) patch.phone = student.phone;
  if (student.student_no) patch.student_no = student.student_no;

  if (Object.keys(patch).length > 0) {
    const update = await fetch(`${url}/rest/v1/profiles?id=eq.${profile.id}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify(patch),
    });
    if (!update.ok) {
      throw new Error(`profile: ${update.status} ${await update.text()}`);
    }
  }

  const documents = student.documents.map(({ file_name, ...extract }) => ({
    owner_id: profile.id,
    leave_request_id: null,
    file_path: "",
    file_name,
    ai_status: "extracted",
    ai_extract: { ...extract, source: payload.source },
  }));

  // Replace only details-only identity rows (empty file_path). A scan the
  // student uploaded from the profile page keeps its row.
  const existing = await fetch(
    `${url}/rest/v1/documents?select=id&owner_id=eq.${profile.id}&leave_request_id=is.null&file_path=eq.`,
    { headers },
  );
  const old = (await existing.json()) as { id: string }[];
  if (old.length) {
    await fetch(
      `${url}/rest/v1/documents?id=in.(${old.map((doc) => doc.id).join(",")})`,
      { method: "DELETE", headers },
    );
  }

  if (documents.length) {
    const insert = await fetch(`${url}/rest/v1/documents`, {
      method: "POST",
      headers,
      body: JSON.stringify(documents),
    });
    if (!insert.ok) {
      throw new Error(`documents: ${insert.status} ${await insert.text()}`);
    }
  }

  console.log(
    `${student.email}: profile updated, ${documents.length} identity documents recorded`,
  );
}

for (const student of payload.students) {
  await seed(student);
}
