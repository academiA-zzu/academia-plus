import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("../", import.meta.url));
const read = (file: string) => readFileSync(`${root}${file}`, "utf8");

const schema = read("db/schema.sql");
const migration = read("db/fahim-attendance-quiz.sql");
const aiMigration = read("db/kenza-ai-documents.sql");
const accountMigration = read("db/account-control.sql");
const identityAccessMigration = read("db/identity-access-correction.sql");

/**
 * FA-6 asks for index checks, not just arithmetic tests. These assertions pin
 * the indexes the attendance and quiz queries rely on, so deleting one during a
 * later refactor fails the suite instead of quietly making a page slow.
 */
describe("attendance indexes", () => {
  it("has a unique row per student per session", () => {
    expect(schema).toMatch(/unique\s*\(session_id,\s*student_id\)/i);
  });

  it("has the device hash index used by the shared-device trigger", () => {
    expect(schema).toMatch(
      /create index if not exists idx_attendance_device\s+on public\.attendance\s*\(session_id,\s*device_hash\)/i,
    );
  });

  it("indexes open sessions by class", () => {
    expect(migration).toMatch(
      /create index if not exists idx_sessions_open\s+on public\.sessions\s*\(class_id\)\s+where status = 'open'/i,
    );
  });

  it("indexes flags by session and newest first", () => {
    expect(migration).toMatch(
      /create index if not exists idx_flags_session\s+on public\.attendance_flags\s*\(session_id,\s*created_at desc\)/i,
    );
  });
});

describe("quiz indexes", () => {
  it("indexes the class/status list a student and teacher both read", () => {
    expect(migration).toMatch(
      /create index if not exists idx_quizzes_class_status\s+on public\.quizzes\s*\(class_id,\s*status,\s*closes_at\)/i,
    );
  });

  it("keeps questions in their authored order", () => {
    expect(migration).toMatch(
      /create index if not exists idx_quiz_questions_order\s+on public\.quiz_questions\s*\(quiz_id,\s*order_no\)/i,
    );
  });

  it("indexes attempts by quiz and submission time", () => {
    expect(migration).toMatch(
      /create index if not exists idx_quiz_attempts_quiz\s+on public\.quiz_attempts\s*\(quiz_id,\s*submitted_at desc\)/i,
    );
  });
});

describe("integrity migration", () => {
  it("adds the two-minute deadline idempotently", () => {
    expect(migration).toMatch(
      /alter table public\.sessions\s+add column if not exists checkin_closes_at timestamptz/i,
    );
  });

  it("refuses a second or altered submission in the database", () => {
    expect(migration).toMatch(/create trigger trg_quiz_attempt_guard/i);
    expect(migration).toMatch(/A submitted quiz attempt cannot be changed/i);
    expect(migration).toMatch(/submit_quiz\s*\(p_quiz uuid, p_answers jsonb\)/i);
  });

  it("never exposes correct_index through the student projection", () => {
    const view = migration.slice(
      migration.indexOf("view public.quiz_questions_public"),
      migration.indexOf("grant select on public.quiz_questions_public"),
    );
    expect(view).not.toMatch(/correct_index/);
    expect(view).toMatch(/is_class_member/);
  });
});

describe("AI, document and rate-limit migration", () => {
  it("indexes duplicate checks and the AI log", () => {
    expect(aiMigration).toMatch(
      /create index if not exists idx_documents_sha\s+on public\.documents\s*\(sha256\)/i,
    );
    expect(aiMigration).toMatch(
      /create index if not exists idx_ai_kind_time\s+on public\.ai_requests\s*\(kind,\s*created_at desc\)/i,
    );
  });

  it("lets a signed-in user write their own AI log row", () => {
    expect(aiMigration).toMatch(
      /create policy ai_insert on public\.ai_requests/i,
    );
    expect(aiMigration).toMatch(/user_id = auth\.uid\(\) or user_id is null/i);
  });

  it("lets a teacher verify an activity and open its evidence", () => {
    expect(aiMigration).toMatch(
      /create policy activities_faculty_review on public\.activities/i,
    );
    expect(aiMigration).toMatch(
      /create policy documents_activity_faculty on public\.documents/i,
    );
  });

  it("checks duplicates without exposing another student's file", () => {
    expect(aiMigration).toMatch(
      /create or replace function public\.document_duplicate_count/i,
    );
    expect(aiMigration).toMatch(/select count\(\*\)::integer/i);
  });

  it("creates an atomic rate-limit function", () => {
    expect(aiMigration).toMatch(
      /create table if not exists public\.rate_limit_events/i,
    );
    expect(aiMigration).toMatch(
      /create or replace function public\.take_rate_limit/i,
    );
    expect(aiMigration).toMatch(/security definer/i);
  });

  it("lets a student withdraw a pending leave request", () => {
    expect(aiMigration).toMatch(
      /create policy leave_student_delete on public\.leave_requests/i,
    );
    expect(aiMigration).toMatch(/for delete using \(student_id = auth\.uid\(\)/i);
  });

  it("adds storage policies instead of leaving uploads to a manual step", () => {
    expect(aiMigration).toMatch(/insert into storage\.buckets/i);
    expect(aiMigration).toMatch(
      /create policy documents_owner_insert on storage\.objects/i,
    );
    expect(aiMigration).toMatch(
      /create policy documents_faculty_read on storage\.objects/i,
    );
    expect(aiMigration).toMatch(/storage\.foldername\(name\)\)\[1\]/i);
  });
});

describe("account control migration", () => {
  it("resolves a roll number to an email without exposing other fields", () => {
    expect(accountMigration).toMatch(
      /create or replace function public\.login_email_for_id/i,
    );
    expect(accountMigration).toMatch(/student_no = trim\(p_id\) or staff_no = trim\(p_id\)/i);
    expect(accountMigration).toMatch(/grant execute on function public\.login_email_for_id\(text\) to authenticated/i);
  });

  it("does not expose the ID lookup to anonymous callers", () => {
    expect(accountMigration).not.toMatch(/login_email_for_id\(text\) to anon/i);
  });

  it("locks administrator-owned profile fields for non-admins", () => {
    expect(accountMigration).toMatch(/create or replace function public\.guard_profile_fields/i);
    expect(accountMigration).toMatch(/new\.student_no is distinct from old\.student_no/i);
    expect(accountMigration).toMatch(/new\.role\s+is distinct from old\.role/i);
    expect(accountMigration).toMatch(/create trigger trg_profiles_guard_fields/i);
  });

  it("still lets the service key and seeds update profiles", () => {
    expect(accountMigration).toMatch(/auth\.uid\(\) is null or public\.is_admin\(\)/i);
  });
});

describe("identity access correction migration", () => {
  it("blocks a student from changing their own phone number", () => {
    expect(identityAccessMigration).toMatch(
      /old\.role = 'student' and new\.phone is distinct from old\.phone/i,
    );
    expect(identityAccessMigration).toMatch(/Phone number is updated by the faculty/i);
  });

  it("removes administrator access to identity documents and their files", () => {
    expect(identityAccessMigration).toMatch(
      /drop policy if exists documents_admin_all on storage\.objects/i,
    );
    expect(identityAccessMigration).not.toMatch(/create policy documents_admin_all/i);
  });

  it("lets class faculty read and update identity documents", () => {
    expect(identityAccessMigration).toMatch(
      /create policy documents_read on public\.documents/i,
    );
    expect(identityAccessMigration).toMatch(
      /create policy documents_faculty_identity_update on public\.documents/i,
    );
    expect(identityAccessMigration).toMatch(
      /documents\.leave_request_id is null[\s\S]{0,220}c\.faculty_id = auth\.uid\(\)/i,
    );
  });

  it("lets a student insert only leave or activity evidence", () => {
    expect(identityAccessMigration).toMatch(
      /create policy documents_owner_insert on public\.documents/i,
    );
    expect(identityAccessMigration).toMatch(
      /'leave_evidence', 'activity_evidence'/i,
    );
  });

  it("is the last file in the documented migration order and the setup script", () => {
    const readme = read("README.md");
    const account = readme.indexOf("db/account-control.sql");
    const correction = readme.indexOf("db/identity-access-correction.sql");
    expect(account).toBeGreaterThan(-1);
    expect(correction).toBeGreaterThan(account);
    const setup = read("scripts/finish-setup.ps1");
    expect(setup.indexOf("db/account-control.sql")).toBeGreaterThan(-1);
    expect(setup.indexOf("db/identity-access-correction.sql")).toBeGreaterThan(
      setup.indexOf("db/account-control.sql"),
    );
  });
});
