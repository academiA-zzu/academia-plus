"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { createAccount } from "@/lib/accounts";
import { parseCsv } from "@/lib/csv";
import { passwordError } from "@/lib/password";
import { recordAudit } from "@/lib/staff";
import { universities } from "@/lib/universities";

export type BulkRowResult = {
  row: number;
  name: string;
  email: string;
  ok: boolean;
  message: string;
};

export type BulkRegisterState = {
  ok: boolean;
  message: string;
  results: BulkRowResult[];
};

const HEADERS = [
  "full_name",
  "email",
  "role",
  "id_number",
  "password",
  "department",
  "class_code",
] as const;

const MAX_ROWS = 100;

function universityForEmail(email: string) {
  return universities.find((university) =>
    university.domains.some((domain) => email.endsWith(`@${domain}`)),
  );
}

/**
 * Registers a batch of students or faculty from a CSV pasted by an admin.
 *
 * The same rules as the single registrar apply per row: admin university only,
 * official email domain, unique ID and email, no phone field. Each row reports
 * its own result; a bad row never silently disappears.
 */
export async function bulkRegisterPeople(
  formData: FormData,
): Promise<BulkRegisterState> {
  const { supabase, user, profile } = await requireRole("admin");

  const csv = String(formData.get("csv") ?? "");
  if (!csv.trim()) {
    return {
      ok: false,
      message: "Paste CSV text or choose a CSV file first.",
      results: [],
    };
  }

  const table = parseCsv(csv);
  if (table.length < 2) {
    return {
      ok: false,
      message: "The CSV needs a header row plus at least one data row.",
      results: [],
    };
  }

  const header = table[0].map((cell) => cell.trim().toLowerCase());
  const index = new Map(header.map((name, position) => [name, position]));
  const missing = HEADERS.filter((name) => !index.has(name));
  if (missing.length > 0) {
    return {
      ok: false,
      message: `Missing CSV column${missing.length === 1 ? "" : "s"}: ${missing.join(", ")}.`,
      results: [],
    };
  }
  if (table.length - 1 > MAX_ROWS) {
    return {
      ok: false,
      message: `A batch can contain at most ${MAX_ROWS} rows. Split the file and run it again.`,
      results: [],
    };
  }

  const adminUniversity = universities.find(
    (entry) => entry.name === profile.university,
  );
  if (!adminUniversity) {
    return {
      ok: false,
      message:
        "Your administrator account has no university set. Fix that before registering people.",
      results: [],
    };
  }

  const { data: classRows, error: classError } = await supabase
    .from("classes")
    .select("id, code")
    .order("code");
  if (classError) {
    return {
      ok: false,
      message: `Could not load classes: ${classError.message}`,
      results: [],
    };
  }
  const classByCode = new Map(
    ((classRows ?? []) as { id: string; code: string }[]).map((row) => [
      row.code.toUpperCase(),
      row.id,
    ]),
  );

  const results: BulkRowResult[] = [];
  const cell = (row: string[], name: (typeof HEADERS)[number]) =>
    (row[index.get(name)!] ?? "").trim();

  for (let position = 1; position < table.length; position += 1) {
    const row = table[position];
    const lineNumber = position + 1;
    const fullName = cell(row, "full_name");
    const email = cell(row, "email").toLowerCase();
    const role = cell(row, "role").toLowerCase();
    const idNumber = cell(row, "id_number");
    const password = cell(row, "password");
    const department = cell(row, "department");
    const classCode = cell(row, "class_code").toUpperCase();

    const fail = (message: string) => {
      results.push({
        row: lineNumber,
        name: fullName || "—",
        email: email || "—",
        ok: false,
        message,
      });
    };

    if (fullName.length < 3) {
      fail("Full name must be at least 3 characters.");
      continue;
    }
    if (role !== "student" && role !== "faculty") {
      fail("Role must be student or faculty.");
      continue;
    }
    if (!idNumber) {
      fail(role === "student" ? "Roll number is required." : "Staff number is required.");
      continue;
    }
    const passwordProblem = passwordError(password);
    if (passwordProblem) {
      fail(passwordProblem);
      continue;
    }
    const university = universityForEmail(email);
    if (!university) {
      fail("Use a supported official university email address.");
      continue;
    }
    if (university.slug !== adminUniversity.slug) {
      fail(`You can register ${adminUniversity.name} accounts only.`);
      continue;
    }

    let classId: string | null = null;
    if (classCode) {
      if (role !== "student") {
        fail("Class code can only be set for student rows.");
        continue;
      }
      classId = classByCode.get(classCode) ?? null;
      if (!classId) {
        fail(`Class code ${classCode} was not found.`);
        continue;
      }
    }

    const created = await createAccount({
      email,
      password,
      fullName,
      role,
      idNumber,
      department: department || null,
      university: adminUniversity.name,
    });
    if (!created.ok) {
      fail(created.message);
      continue;
    }

    if (role === "student" && classId) {
      const { error: memberError } = await supabase
        .from("class_members")
        .insert({ class_id: classId, student_id: created.userId });
      if (memberError) {
        await recordAudit(supabase, user.id, "create", "profiles", created.userId, {
          email,
          role,
          id_number: idNumber,
          class_id: null,
          batch: "csv",
        });
        fail(
          `Account created, but class enrolment failed: ${memberError.message}. Add the student from Classes.`,
        );
        continue;
      }
    }

    await recordAudit(supabase, user.id, "create", "profiles", created.userId, {
      email,
      role,
      id_number: idNumber,
      class_id: classId,
      batch: "csv",
    });
    results.push({
      row: lineNumber,
      name: fullName,
      email,
      ok: true,
      message: "Registered.",
    });
  }

  const succeeded = results.filter((row) => row.ok).length;
  const failed = results.length - succeeded;

  revalidatePath("/admin/people");
  revalidatePath("/admin/classes");
  revalidatePath("/admin");
  revalidatePath("/admin/register/bulk");

  return {
    ok: succeeded > 0,
    message:
      failed === 0
        ? `${succeeded} account${succeeded === 1 ? "" : "s"} registered.`
        : `${succeeded} registered, ${failed} failed. Review the row messages below.`,
    results,
  };
}
