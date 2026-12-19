import { NextResponse, type NextRequest } from "next/server";
import { getSessionProfile } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { recordAudit } from "@/lib/staff";

export const dynamic = "force-dynamic";

type SupabaseResult<T> = PromiseLike<{
  data: T[] | null;
  error: { message: string } | null;
}>;

async function fetchAll<T>(
  run: (from: number, to: number) => SupabaseResult<unknown>,
): Promise<{ rows: T[]; error: string | null }> {
  const rows: T[] = [];
  const pageSize = 500;
  for (let from = 0; from < 20_000; from += pageSize) {
    const { data, error } = await run(from, from + pageSize - 1);
    if (error) return { rows, error: error.message };
    const chunk = (data ?? []) as T[];
    rows.push(...chunk);
    if (chunk.length < pageSize) break;
  }
  return { rows, error: null };
}

const DATASETS = [
  "people",
  "classes",
  "rosters",
  "attendance",
  "leave",
  "audit",
] as const;

type Dataset = (typeof DATASETS)[number];

function isDataset(value: string | null): value is Dataset {
  return Boolean(value && (DATASETS as readonly string[]).includes(value));
}

function isoOrEmpty(value: string | null) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}

/**
 * Admin-only CSV export endpoint.
 *
 * Every request re-checks the database role. Exports never include phone
 * numbers, identity documents, leave reasons, storage paths or attachment
 * metadata. Values are formula-safe through lib/csv.ts.
 */
export async function GET(request: NextRequest) {
  const { supabase, user, profile } = await getSessionProfile();
  if (!user) {
    return NextResponse.json({ error: "Sign in first." }, { status: 401 });
  }
  if (!profile || profile.role !== "admin" || profile.is_active === false) {
    return NextResponse.json(
      { error: "Administrator access is required." },
      { status: 403 },
    );
  }

  const params = request.nextUrl.searchParams;
  const dataset = params.get("dataset");
  if (!isDataset(dataset)) {
    return NextResponse.json(
      { error: `Unknown dataset. Choose one of: ${DATASETS.join(", ")}.` },
      { status: 400 },
    );
  }

  let csv = "";
  let rowCount = 0;
  let error: string | null = null;

  if (dataset === "people") {
    const result = await fetchAll<{
      id: string;
      full_name: string | null;
      email: string;
      role: string;
      student_no: string | null;
      staff_no: string | null;
      department: string | null;
      university: string | null;
      is_active: boolean;
      created_at: string;
    }>((from, to) =>
      supabase
        .from("profiles")
        .select(
          "id, full_name, email, role, student_no, staff_no, department, university, is_active, created_at",
        )
        .order("role")
        .order("full_name")
        .range(from, to),
    );
    error = result.error;
    rowCount = result.rows.length;
    csv = toCsv(
      [
        "id",
        "full_name",
        "email",
        "role",
        "student_no",
        "staff_no",
        "department",
        "university",
        "is_active",
        "created_at",
      ],
      result.rows.map((row) => [
        row.id,
        row.full_name,
        row.email,
        row.role,
        row.student_no,
        row.staff_no,
        row.department,
        row.university,
        row.is_active,
        row.created_at,
      ]),
    );
  } else if (dataset === "classes") {
    const result = await fetchAll<{
      id: string;
      code: string;
      name: string;
      department: string | null;
      semester: string | null;
      is_active: boolean;
      created_at: string;
      profiles: { full_name: string | null; email: string } | null;
    }>((from, to) =>
      supabase
        .from("classes")
        .select(
          "id, code, name, department, semester, is_active, created_at, profiles!classes_faculty_id_fkey(full_name, email)",
        )
        .order("code")
        .range(from, to),
    );
    error = result.error;
    rowCount = result.rows.length;
    csv = toCsv(
      [
        "id",
        "code",
        "name",
        "department",
        "semester",
        "teacher_name",
        "teacher_email",
        "is_active",
        "created_at",
      ],
      result.rows.map((row) => [
        row.id,
        row.code,
        row.name,
        row.department,
        row.semester,
        row.profiles?.full_name ?? null,
        row.profiles?.email ?? null,
        row.is_active,
        row.created_at,
      ]),
    );
  } else if (dataset === "rosters") {
    const result = await fetchAll<{
      class_id: string;
      student_id: string;
      joined_at: string;
      classes: { code: string; name: string } | null;
      profiles: {
        full_name: string | null;
        email: string;
        student_no: string | null;
      } | null;
    }>((from, to) =>
      supabase
        .from("class_members")
        .select(
          "class_id, student_id, joined_at, classes(code, name), profiles!class_members_student_id_fkey(full_name, email, student_no)",
        )
        .range(from, to),
    );
    error = result.error;
    rowCount = result.rows.length;
    csv = toCsv(
      [
        "class_code",
        "class_name",
        "student_id",
        "student_no",
        "full_name",
        "email",
        "joined_at",
      ],
      result.rows.map((row) => [
        row.classes?.code ?? null,
        row.classes?.name ?? null,
        row.student_id,
        row.profiles?.student_no ?? null,
        row.profiles?.full_name ?? null,
        row.profiles?.email ?? null,
        row.joined_at,
      ]),
    );
  } else if (dataset === "attendance") {
    const [stats, classes, people] = await Promise.all([
      fetchAll<{
        class_id: string;
        student_id: string;
        sessions_held: number;
        sessions_attended: number;
        percentage: number | null;
        below_threshold: boolean;
      }>((from, to) =>
        supabase
          .from("attendance_stats")
          .select(
            "class_id, student_id, sessions_held, sessions_attended, percentage, below_threshold",
          )
          .range(from, to),
      ),
      fetchAll<{ id: string; code: string; name: string }>((from, to) =>
        supabase.from("classes").select("id, code, name").range(from, to),
      ),
      fetchAll<{
        id: string;
        full_name: string | null;
        email: string;
        student_no: string | null;
      }>((from, to) =>
        supabase
          .from("profiles")
          .select("id, full_name, email, student_no")
          .eq("role", "student")
          .range(from, to),
      ),
    ]);
    error = stats.error ?? classes.error ?? people.error;
    const classMap = new Map(classes.rows.map((row) => [row.id, row]));
    const peopleMap = new Map(people.rows.map((row) => [row.id, row]));
    rowCount = stats.rows.length;
    csv = toCsv(
      [
        "class_code",
        "class_name",
        "student_no",
        "full_name",
        "email",
        "sessions_held",
        "sessions_attended",
        "percentage",
        "below_threshold",
      ],
      stats.rows.map((row) => [
        classMap.get(row.class_id)?.code ?? null,
        classMap.get(row.class_id)?.name ?? null,
        peopleMap.get(row.student_id)?.student_no ?? null,
        peopleMap.get(row.student_id)?.full_name ?? null,
        peopleMap.get(row.student_id)?.email ?? null,
        row.sessions_held,
        row.sessions_attended,
        row.percentage,
        row.below_threshold,
      ]),
    );
  } else if (dataset === "leave") {
    const result = await fetchAll<{
      class_id: string | null;
      type: string;
      from_date: string;
      to_date: string;
      status: string;
      created_at: string;
      profiles: {
        full_name: string | null;
        email: string;
        student_no: string | null;
      } | null;
      classes: { code: string; name: string } | null;
    }>((from, to) =>
      supabase
        .from("leave_requests")
        .select(
          "class_id, type, from_date, to_date, status, created_at, profiles!leave_requests_student_id_fkey(full_name, email, student_no), classes(code, name)",
        )
        .order("created_at", { ascending: false })
        .range(from, to),
    );
    error = result.error;
    rowCount = result.rows.length;
    csv = toCsv(
      [
        "class_code",
        "class_name",
        "student_no",
        "full_name",
        "email",
        "type",
        "from_date",
        "to_date",
        "status",
        "created_at",
      ],
      result.rows.map((row) => [
        row.classes?.code ?? null,
        row.classes?.name ?? null,
        row.profiles?.student_no ?? null,
        row.profiles?.full_name ?? null,
        row.profiles?.email ?? null,
        row.type,
        row.from_date,
        row.to_date,
        row.status,
        row.created_at,
      ]),
    );
  } else {
    const fromFilter = isoOrEmpty(params.get("from"));
    const toFilter = isoOrEmpty(params.get("to"));
    const action = String(params.get("action") ?? "").trim().slice(0, 40);
    const entity = String(params.get("entity") ?? "").trim().slice(0, 60);
    const record = params.get("record");
    const recordIsUuid = Boolean(
      record &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
          record,
        ),
    );
    if (record && !recordIsUuid) {
      return NextResponse.json(
        { error: "The record filter must be a full UUID." },
        { status: 400 },
      );
    }
    const result = await fetchAll<{
      id: number;
      created_at: string;
      action: string;
      entity: string;
      entity_id: string | null;
      actor_id: string | null;
      after: Record<string, unknown> | null;
    }>((from, to) => {
      let query = supabase
        .from("audit_log")
        .select(
          "id, created_at, action, entity, entity_id, actor_id, after",
        )
        .order("created_at", { ascending: false });
      if (fromFilter) query = query.gte("created_at", fromFilter);
      if (toFilter) query = query.lte("created_at", toFilter);
      if (action) query = query.eq("action", action);
      if (entity) query = query.eq("entity", entity);
      if (record && recordIsUuid) query = query.eq("entity_id", record);
      return query.range(from, to);
    });
    error = result.error;
    const actorIds = Array.from(
      new Set(result.rows.map((row) => row.actor_id).filter(Boolean)),
    ) as string[];
    const actors = actorIds.length
      ? await supabase
          .from("profiles")
          .select("id, full_name, email")
          .in("id", actorIds)
      : { data: [], error: null };
    error = error ?? actors.error?.message ?? null;
    const actorMap = new Map(
      (
        (actors.data ?? []) as {
          id: string;
          full_name: string | null;
          email: string;
        }[]
      ).map((row) => [row.id, row]),
    );
    rowCount = result.rows.length;
    csv = toCsv(
      [
        "id",
        "created_at",
        "actor_id",
        "actor_name",
        "actor_email",
        "action",
        "entity",
        "entity_id",
        "after",
      ],
      result.rows.map((row) => [
        row.id,
        row.created_at,
        row.actor_id,
        row.actor_id ? (actorMap.get(row.actor_id)?.full_name ?? null) : "System",
        row.actor_id ? (actorMap.get(row.actor_id)?.email ?? null) : null,
        row.action,
        row.entity,
        row.entity_id,
        row.after ? JSON.stringify(row.after) : null,
      ]),
    );
  }

  if (error) {
    return NextResponse.json(
      { error: `Export failed: ${error}` },
      { status: 500 },
    );
  }

  await recordAudit(supabase, user.id, "export", "admin_exports", null, {
    dataset,
    row_count: rowCount,
    format: "csv",
  });

  const date = new Date().toISOString().slice(0, 10);
  return new Response(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="academia-plus-${dataset}-${date}.csv"`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
