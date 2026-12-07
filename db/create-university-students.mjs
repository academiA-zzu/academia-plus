#!/usr/bin/env node
/**
 * Seeds two student accounts for every university in the picker.
 *
 *   node db/create-university-students.mjs
 *
 * Needs SUPABASE_SERVICE_ROLE_KEY in .env.local. That key bypasses Row Level
 * Security, so it stays on this machine and is never committed, never pasted
 * into the app and never sent to the browser.
 *
 * Safe to run twice: an account that already exists is updated instead of
 * duplicated, so a half-finished run can simply be repeated.
 *
 * The university list mirrors lib/universities.ts. Keep the two in step.
 */

import fs from "node:fs";
import path from "node:path";

const PASSWORD = "AcademiA#2026";
const DEPARTMENT = "Software Engineering";

/** slug, university name, email domain — same order as lib/universities.ts. */
const universities = [
  ["zzu", "Zhengzhou University", "zzu.edu.cn"],
  ["henu", "Henan University", "henu.edu.cn"],
  ["haust", "Henan University of Science and Technology", "haust.edu.cn"],
  ["hpu", "Henan Polytechnic University", "hpu.edu.cn"],
  ["haut", "Henan University of Technology", "haut.edu.cn"],
  ["zut", "Zhongyuan University of Technology", "zut.edu.cn"],
  ["zzuli", "Zhengzhou University of Light Industry", "zzuli.edu.cn"],
  ["huel", "Henan University of Economics and Law", "huel.edu.cn"],
  ["henau", "Henan Agricultural University", "henau.edu.cn"],
  ["htu", "Henan Normal University", "htu.edu.cn"],
];

/**
 * Zhengzhou University is the real team: five accounts made by hand
 * (nk, siam, kenza, fahim, akib). Two fictional students there would put
 * invented names beside real classmates in /admin, so it is skipped — the
 * other nine universities get the demo pair.
 */
const SEEDED = universities.filter(([slug]) => slug !== "zzu");

/** Two names per university, in the same order as the list above. */
const names = [
  ["Li Wei", "Wang Fang"],
  ["Zhang Min", "Chen Jie"],
  ["Liu Yang", "Zhao Lei"],
  ["Sun Yue", "Zhou Hao"],
  ["Wu Ting", "Xu Kai"],
  ["Ma Lin", "Guo Xin"],
  ["He Yan", "Gao Bo"],
  ["Lin Xiao", "Tang Yu"],
  ["Deng Hui", "Feng Rui"],
  ["Cao Ning", "Peng Bo"],
];

function readEnv() {
  const file = path.join(process.cwd(), ".env.local");
  const env = {};

  for (const line of fs.readFileSync(file, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const eq = trimmed.indexOf("=");
    if (eq < 0) continue;

    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    env[key] = value;
  }

  return env;
}

const env = readEnv();
const base = env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY;

if (!base || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.\n" +
      "Supabase dashboard → Project Settings → API → service_role (secret).",
  );
  process.exit(1);
}

async function api(pathname, { method = "GET", body, headers = {} } = {}) {
  const response = await fetch(`${base}${pathname}`, {
    method,
    headers: {
      apikey: serviceKey,
      Authorization: `Bearer ${serviceKey}`,
      "Content-Type": "application/json",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    const message =
      data?.msg ?? data?.message ?? data?.error_description ?? text;
    throw new Error(`${method} ${pathname} → ${response.status} ${message}`);
  }

  return data;
}

async function existingUsersByEmail() {
  const map = new Map();
  let page = 1;

  for (;;) {
    const data = await api(`/auth/v1/admin/users?page=${page}&per_page=200`);
    const users = data?.users ?? [];

    for (const user of users) {
      if (user.email) map.set(user.email.toLowerCase(), user);
    }

    if (users.length < 200) break;
    page += 1;
  }

  return map;
}

function students() {
  const list = [];

  universities.forEach(([slug, university, domain], index) => {
    if (slug === "zzu") return; // see SEEDED above

    const [first, second] = names[index];

    [first, second].forEach((fullName, position) => {
      list.push({
        email: `student${position + 1}@${domain}`,
        fullName,
        studentNo: `2024${String(index + 1).padStart(2, "0")}00${position + 1}`,
        university,
        slug,
      });
    });
  });

  return list;
}

const profilesWithoutUniversityColumn = new Set();

async function saveProfile(id, student) {
  const body = {
    full_name: student.fullName,
    email: student.email,
    role: "student",
    student_no: student.studentNo,
    department: DEPARTMENT,
    is_active: true,
  };

  if (!profilesWithoutUniversityColumn.has(student.email)) {
    try {
      await api(`/rest/v1/profiles?id=eq.${id}`, {
        method: "PATCH",
        body: { ...body, university: student.university },
        headers: { Prefer: "return=minimal" },
      });
      return;
    } catch (error) {
      // The column arrives with a one-line migration; until it is there, the
      // rest of the profile is still worth writing.
      if (!/university/i.test(error.message)) throw error;
      profilesWithoutUniversityColumn.add(student.email);
    }
  }

  await api(`/rest/v1/profiles?id=eq.${id}`, {
    method: "PATCH",
    body,
    headers: { Prefer: "return=minimal" },
  });
}

async function main() {
  const existing = await existingUsersByEmail();
  const list = students();
  const created = [];
  const updated = [];

  for (const student of list) {
    const metadata = {
      full_name: student.fullName,
      student_no: student.studentNo,
      role: "student",
      university: student.university,
    };

    const found = existing.get(student.email.toLowerCase());
    let id;

    if (found) {
      const data = await api(`/auth/v1/admin/users/${found.id}`, {
        method: "PUT",
        body: {
          password: PASSWORD,
          email_confirm: true,
          user_metadata: metadata,
        },
      });
      id = data.id;
      updated.push(student.email);
    } else {
      const data = await api("/auth/v1/admin/users", {
        method: "POST",
        body: {
          email: student.email,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: metadata,
        },
      });
      id = data.id;
      created.push(student.email);
    }

    await saveProfile(id, student);
    process.stdout.write(`.`);
  }

  console.log("\n");

  for (const [slug, university] of SEEDED.map((u) => [u[0], u[1]])) {
    const two = list.filter((s) => s.slug === slug);
    console.log(
      `${university.padEnd(46)} ${two.map((s) => `${s.fullName} <${s.email}>`).join("  |  ")}`,
    );
  }

  console.log(
    `\ncreated ${created.length}, updated ${updated.length}, total ${list.length}`,
  );
  console.log(`password for every seeded student: ${PASSWORD}`);
}

main().catch((error) => {
  console.error("\nFailed:", error.message);
  process.exit(1);
});
