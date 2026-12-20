/**
 * Student ↔ teacher messaging.
 *
 * One thread per (student, teacher, class). The database decides who may read
 * and write; this module only shapes the rows for the screens, so a teacher
 * never has to be trusted with an identifier that came from the browser.
 *
 * The table arrives with db/messaging.sql. Until that file has been run the
 * pages say so instead of throwing, which is why every read here returns an
 * empty list on a missing table rather than an error the caller must handle.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

export type ChatMessage = {
  id: string;
  sender_id: string;
  body: string;
  created_at: string;
  read_by_student_at: string | null;
  read_by_faculty_at: string | null;
};

export type Contact = {
  /** The other person in the thread: teacher for a student, student for a teacher. */
  id: string;
  full_name: string | null;
  email: string;
  /** Student number or staff number, whichever the account has. */
  number: string | null;
  class_id: string;
  class_code: string;
  last_body: string | null;
  last_at: string | null;
  /** Messages the other side sent that this person has not opened. */
  unread: number;
};

type Row = Record<string, unknown>;

const MESSAGE_COLUMNS =
  "id, sender_id, body, created_at, read_by_student_at, read_by_faculty_at";

/** True when the messages table has not been created yet. */
function missingTable(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = (error.message ?? "").toLowerCase();
  return (
    error.code === "42P01" ||
    error.code === "PGRST205" ||
    message.includes("does not exist") ||
    message.includes("could not find the table") ||
    message.includes("schema cache")
  );
}

export async function messagingReady(supabase: SupabaseClient) {
  const { error } = await supabase.from("messages").select("id").limit(1);
  return !missingTable(error);
}

/** True when a helper function from db/messaging.sql has not been created yet. */
function missingFunction(error: { code?: string; message?: string } | null) {
  if (!error) return false;
  const message = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST202" ||
    message.includes("could not find the function") ||
    message.includes("does not exist")
  );
}

/**
 * The teachers this student can write to: one per class they sit in.
 *
 * The rows come from `my_teachers()`, not from an embed, because a student is
 * not allowed to read anybody else's profile — and opening that table to every
 * student would expose a teacher's phone number to people who only need a name.
 * The function returns the four fields this screen shows and nothing more.
 *
 * `null` means the helper has not been created yet: the SQL file that adds the
 * messages table adds this too, so the page asks for it in the same breath.
 */
export async function getStudentContacts(
  supabase: SupabaseClient,
  studentId: string,
): Promise<Contact[] | null> {
  // The teacher list and the thread headers are independent; fetching them
  // together saves a round trip on the messages screen.
  const [{ data: teachers, error }, { data: messages }] = await Promise.all([
    supabase.rpc("my_teachers"),
    supabase
      .from("messages")
      .select(
        "id, sender_id, faculty_id, body, created_at, read_by_student_at",
      )
      .eq("student_id", studentId)
      .order("created_at", { ascending: false }),
  ]);

  if (error) {
    if (missingFunction(error)) return null;
    return [];
  }

  const rows = (teachers ?? []) as Row[];
  if (rows.length === 0) return [];

  const latest = new Map<string, Row>();
  const unread = new Map<string, number>();
  for (const message of (messages ?? []) as Row[]) {
    const facultyId = message.faculty_id as string;
    if (!latest.has(facultyId)) latest.set(facultyId, message);
    if (
      message.sender_id !== studentId &&
      message.read_by_student_at === null
    ) {
      unread.set(facultyId, (unread.get(facultyId) ?? 0) + 1);
    }
  }

  const seen = new Set<string>();
  const contacts: Contact[] = [];
  for (const teacher of rows) {
    const facultyId = teacher.faculty_id as string;
    if (seen.has(facultyId)) continue;
    seen.add(facultyId);
    const last = latest.get(facultyId);
    contacts.push({
      id: facultyId,
      full_name: (teacher.full_name as string | null) ?? null,
      email: (teacher.email as string) ?? "",
      number: (teacher.staff_no as string | null) ?? null,
      class_id: teacher.class_id as string,
      class_code: (teacher.class_code as string) ?? "Class",
      last_body: (last?.body as string | null) ?? null,
      last_at: (last?.created_at as string | null) ?? null,
      unread: unread.get(facultyId) ?? 0,
    });
  }

  return contacts.sort((a, b) =>
    (b.last_at ?? "").localeCompare(a.last_at ?? ""),
  );
}

/**
 * Everyone on this teacher's rosters, whether or not they have written yet.
 *
 * A teacher should be able to open a conversation with a student who is
 * quietly falling behind, so the roster — not the message history — is the
 * source of the list.
 */
export async function getFacultyContacts(
  supabase: SupabaseClient,
  facultyId: string,
  classIds: string[],
): Promise<Contact[]> {
  if (classIds.length === 0) return [];

  const [{ data: members }, { data: messages }, { data: classes }] =
    await Promise.all([
      supabase
        .from("class_members")
        .select(
          "class_id, student_id, profiles!class_members_student_id_fkey(id, full_name, email, student_no)",
        )
        .in("class_id", classIds),
      supabase
        .from("messages")
        .select("id, sender_id, student_id, body, created_at, read_by_faculty_at")
        .eq("faculty_id", facultyId)
        .order("created_at", { ascending: false }),
      supabase.from("classes").select("id, code").in("id", classIds),
    ]);

  const classCodes = new Map<string, string>();
  for (const klass of (classes ?? []) as Row[]) {
    classCodes.set(klass.id as string, klass.code as string);
  }

  const latest = new Map<string, Row>();
  const unread = new Map<string, number>();
  for (const message of (messages ?? []) as Row[]) {
    const studentId = message.student_id as string;
    if (!latest.has(studentId)) latest.set(studentId, message);
    if (
      message.sender_id !== facultyId &&
      message.read_by_faculty_at === null
    ) {
      unread.set(studentId, (unread.get(studentId) ?? 0) + 1);
    }
  }

  const contacts = new Map<string, Contact>();
  for (const member of (members ?? []) as Row[]) {
    const student = member.profiles as Row | null;
    const studentId = member.student_id as string;
    if (!student || contacts.has(studentId)) continue;
    const classId = member.class_id as string;
    const last = latest.get(studentId);
    contacts.set(studentId, {
      id: studentId,
      full_name: (student.full_name as string | null) ?? null,
      email: (student.email as string) ?? "",
      number: (student.student_no as string | null) ?? null,
      class_id: classId,
      class_code: classCodes.get(classId) ?? "Class",
      last_body: (last?.body as string | null) ?? null,
      last_at: (last?.created_at as string | null) ?? null,
      unread: unread.get(studentId) ?? 0,
    });
  }

  return Array.from(contacts.values()).sort((a, b) => {
    // Anyone waiting for an answer rises to the top; then the most recent.
    if (a.unread !== b.unread) return b.unread - a.unread;
    return (b.last_at ?? "").localeCompare(a.last_at ?? "");
  });
}

export async function getThread(
  supabase: SupabaseClient,
  studentId: string,
  facultyId: string,
): Promise<ChatMessage[]> {
  const { data } = await supabase
    .from("messages")
    .select(MESSAGE_COLUMNS)
    .eq("student_id", studentId)
    .eq("faculty_id", facultyId)
    .order("created_at", { ascending: true })
    .limit(300);

  return (data ?? []) as ChatMessage[];
}

/**
 * Mark the other side's messages in one thread as read.
 *
 * Called while the thread is on screen, so the unread badge falls to zero as
 * soon as the person has actually seen the messages.
 */
export async function markThreadRead(
  supabase: SupabaseClient,
  {
    studentId,
    facultyId,
    reader,
  }: { studentId: string; facultyId: string; reader: "student" | "faculty" },
) {
  const stamp = new Date().toISOString();
  const column =
    reader === "student" ? "read_by_student_at" : "read_by_faculty_at";

  const query = supabase
    .from("messages")
    .update({ [column]: stamp })
    .eq("student_id", studentId)
    .eq("faculty_id", facultyId)
    .neq("sender_id", reader === "student" ? studentId : facultyId)
    .is(column, null);

  try {
    await query;
  } catch {
    // Reading is not blocked by a failed marker; the next visit tries again.
  }
}

/** Unread messages across every thread, for the badge in the shell. */
export async function unreadTotal(
  supabase: SupabaseClient,
  me: string,
  role: "student" | "faculty",
): Promise<number | null> {
  const column =
    role === "student" ? "read_by_student_at" : "read_by_faculty_at";
  const columnMatch = role === "student" ? "student_id" : "faculty_id";

  const { count, error } = await supabase
    .from("messages")
    .select("id", { count: "exact", head: true })
    .eq(columnMatch, me)
    .neq("sender_id", me)
    .is(column, null);

  if (missingTable(error)) return null;
  return count ?? 0;
}

/* ---------- display helpers ------------------------------------------ */

/** "just now", "12 min ago", "3 h ago", "2 d ago", then a plain date. */
export function relativeTime(value: string | null) {
  if (!value) return "";
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return "";
  const minutes = Math.floor((Date.now() - then) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} d ago`;
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    day: "numeric",
    month: "short",
  }).format(new Date(value));
}

/** The day a message belongs to, in the campus clock, for feed dividers. */
export function dayKey(value: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

export function dayLabel(value: string) {
  const key = dayKey(value);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  if (key === today) return "Today";

  const yesterday = new Date(Date.now() - 86400000);
  if (
    key ===
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(yesterday)
  ) {
    return "Yesterday";
  }

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function clockTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Shanghai",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}
