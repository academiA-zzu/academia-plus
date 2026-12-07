#!/usr/bin/env node
/**
 * Creates NK (admin) and Siam (faculty) accounts for every university.
 * Zhengzhou already has their real accounts; the other nine get the same
 * people in the same roles, so NK can administer and Siam can teach anywhere.
 *
 * Safe to run twice: existing accounts are only updated in profiles.
 */
import fs from "node:fs";

const PASSWORD = "AcademiA#2026";
const universities = [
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

const env = {};
for (const line of fs.readFileSync(".env.local", "utf8").split("\n")) {
  const i = line.indexOf("=");
  if (i > 0 && !line.startsWith("#"))
    env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
}
const base = env.NEXT_PUBLIC_SUPABASE_URL;
const key = env.SUPABASE_SERVICE_ROLE_KEY;

async function api(path, { method = "GET", body, headers = {} } = {}) {
  const r = await fetch(base + path, {
    method,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
      ...headers,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await r.text();
  const data = text ? JSON.parse(text) : null;
  if (!r.ok)
    throw new Error(
      `${method} ${path} -> ${r.status} ${data?.msg ?? data?.message ?? text}`,
    );
  return data;
}

const existing = new Map();
for (let page = 1; ; page++) {
  const data = await api(`/auth/v1/admin/users?page=${page}&per_page=200`);
  for (const u of data.users ?? [])
    if (u.email) existing.set(u.email.toLowerCase(), u);
  if ((data.users ?? []).length < 200) break;
}

let created = 0;
let updated = 0;

for (const [slug, university, domain] of universities) {
  for (const person of [
    { local: "nk", name: "Nakhkhottro Mustafi", role: "admin" },
    { local: "siam", name: "Asibur Rahman Siam", role: "faculty" },
  ]) {
    const email = `${person.local}@${domain}`;
    let user = existing.get(email);

    if (!user) {
      user = await api("/auth/v1/admin/users", {
        method: "POST",
        body: {
          email,
          password: PASSWORD,
          email_confirm: true,
          user_metadata: { full_name: person.name, role: person.role },
        },
      });
      created++;
      console.log("created", email, person.role);
    } else {
      updated++;
    }

    await api(`/rest/v1/profiles?id=eq.${user.id}`, {
      method: "PATCH",
      body: {
        full_name: person.name,
        email,
        role: person.role,
        university,
        department: "Software Engineering",
        staff_no: `${person.role === "admin" ? "ADM" : "FAC"}-${slug.toUpperCase()}`,
        is_active: true,
      },
      headers: { Prefer: "return=minimal" },
    });
  }
}

console.log(`done: ${created} created, ${updated} already existed`);
