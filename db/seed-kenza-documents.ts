/**
 * Kenza Fadel's passport and visa, read by NK from the two document photos he
 * supplied on 7 Dec 2026. No field is guessed: an empty field on the document
 * stays absent here (the X1 visa has no expiry date — it has an entry
 * deadline, and the stay is governed by the residence permit).
 *
 * Run:  npx tsx db/seed-kenza-documents.ts
 * Safe to run twice: her two identity rows are replaced, nothing else moves.
 */
import { readFileSync } from "node:fs";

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
const headers = {
  apikey: key,
  Authorization: `Bearer ${key}`,
  "Content-Type": "application/json",
};
const SOURCE = "Read by NK from the document photos, 7 Dec 2026";

async function main() {
  const profileRes = await fetch(
    `${url}/rest/v1/profiles?select=id&email=eq.kenza@zzu.edu.cn`,
    { headers },
  );
  const [kenza] = (await profileRes.json()) as { id: string }[];
  if (!kenza) throw new Error("kenza@zzu.edu.cn was not found");

  const phone = await fetch(`${url}/rest/v1/profiles?id=eq.${kenza.id}`, {
    method: "PATCH",
    headers,
    body: JSON.stringify({ phone: "1669600000" }),
  });
  if (!phone.ok)
    throw new Error(`phone: ${phone.status} ${await phone.text()}`);

  const documents = [
    {
      owner_id: kenza.id,
      leave_request_id: null,
      file_path: "",
      file_name: "Moroccan passport NG8049275 — details recorded",
      ai_status: "extracted",
      ai_extract: {
        type: "passport",
        source: SOURCE,
        number: "NG8049275",
        country: "Morocco (MAR)",
        nationality: "Moroccan",
        sex: "F",
        date_of_birth: "2006-07-15",
        place_of_birth: "Kenitra, Morocco",
        address: "6 Rue Moulay Abdelhafid, Bloc A Apt 14, Kenitra, Morocco",
        id_card_no: "GG15102",
        authority: "Province de Kenitra",
        issued_on: "2024-04-24",
        expires_on: "2029-04-24",
      },
    },
    {
      owner_id: kenza.id,
      leave_request_id: null,
      file_path: "",
      file_name: "Chinese X1 visa L2863057 — details recorded",
      ai_status: "extracted",
      ai_extract: {
        type: "visa",
        source: SOURCE,
        number: "L2863057",
        category: "X1",
        entries: "01 — single entry",
        issued_on: "2024-07-26",
        issued_at: "Rabat",
        enter_before: "2024-10-26",
        duration_of_each_stay: "000 days after entry",
        passport_no: "NG8049275",
        notes:
          "Required to apply for a residence permit within 30 days from the date of entry. An X1 visa carries no expiry date for the stay itself: the entry deadline above has passed, so the right to stay now depends on the residence permit, which is not on file.",
      },
    },
  ];

  // Replace only her identity documents; leave evidence is untouched.
  const existing = await fetch(
    `${url}/rest/v1/documents?select=id&owner_id=eq.${kenza.id}&leave_request_id=is.null`,
    { headers },
  );
  const old = (await existing.json()) as { id: string }[];
  if (old.length) {
    await fetch(
      `${url}/rest/v1/documents?id=in.(${old.map((d) => d.id).join(",")})`,
      {
        method: "DELETE",
        headers,
      },
    );
  }

  const insert = await fetch(`${url}/rest/v1/documents`, {
    method: "POST",
    headers,
    body: JSON.stringify(documents),
  });
  if (!insert.ok)
    throw new Error(`documents: ${insert.status} ${await insert.text()}`);

  console.log(
    `kenza: phone saved, ${documents.length} identity documents recorded`,
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
