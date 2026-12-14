/**
 * Signed-URL expiry proof for NK-6.
 *
 * 1. the private bucket refuses an unsigned public URL;
 * 2. the student may upload into their own folder (the live upload policy);
 * 3. a signed URL issued for 60 seconds works immediately;
 * 4. the same URL is refused after it expires;
 * 5. the test object is removed again.
 *
 *   node scripts/check-signed-url.mjs
 *
 * Reads .env.local: NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
 * DEMO_PASSWORD. Runs as the demo student, so no service-role key is involved.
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
const password = env.DEMO_PASSWORD || "AcademiA#2026";
const EMAIL = "kenza@zzu.edu.cn";
const TTL = 60;

const auth = await (
  await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: anon, "content-type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password }),
  })
).json();
if (!auth.access_token) throw new Error(`sign-in failed: ${auth.error_description || auth.msg}`);
const uid = auth.user.id;
const headers = { apikey: anon, authorization: `Bearer ${auth.access_token}` };

const local = readFileSync("public/forms/leave-request.pdf");
const path = `${uid}/leave/${Date.now()}-signed-url-proof.pdf`;

const upload = await fetch(`${url}/storage/v1/object/documents/${path}`, {
  method: "POST",
  headers: { ...headers, "content-type": "application/pdf" },
  body: local,
});
console.log(`upload into own folder: ${upload.status} (expected 200)`);
if (!upload.ok) {
  console.log((await upload.text()).slice(0, 200));
  process.exit(1);
}

const unsigned = await fetch(`${url}/storage/v1/object/public/documents/${path}`);
const signedResponse = await fetch(`${url}/storage/v1/object/sign/documents/${path}`, {
  method: "POST",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({ expiresIn: TTL }),
});
const signed = await signedResponse.json();
if (!signed.signedURL) throw new Error(`signing failed: ${JSON.stringify(signed).slice(0, 200)}`);

const signedUrl = `${url}/storage/v1${signed.signedURL}`;
const first = await fetch(signedUrl);
const bytes = first.ok ? (await first.arrayBuffer()).byteLength : 0;

const waitMs = (TTL + 8) * 1000;
console.log(`object: ${path}`);
console.log(`unsigned public URL: ${unsigned.status} (expected 400/404)`);
console.log(`signed URL within ${TTL}s: ${first.status}, ${bytes} bytes (expected 200)`);
console.log(`waiting ${Math.round(waitMs / 1000)}s for expiry…`);
await new Promise((resolve) => setTimeout(resolve, waitMs));
const second = await fetch(signedUrl);
const secondBody = (await second.text()).slice(0, 80);
console.log(`signed URL after expiry: ${second.status} ${secondBody} (expected 400/401/403)`);

const del = await fetch(`${url}/storage/v1/object/documents`, {
  method: "DELETE",
  headers: { ...headers, "content-type": "application/json" },
  body: JSON.stringify({ prefixes: [path] }),
});
console.log(`test object removed: ${del.status} (expected 200)`);

const verdict =
  (unsigned.status === 400 || unsigned.status === 404) &&
  first.status === 200 &&
  bytes > 0 &&
  second.status >= 400 &&
  del.ok;
console.log(verdict ? "PASS: only short-lived signed URLs reach the file." : "FAIL: check the bucket policy.");
process.exitCode = verdict ? 0 : 1;
