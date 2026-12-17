import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { facultyTeachesStudent } from "@/lib/identity-access";

/**
 * Opens one identity scan for a faculty member who teaches the student.
 *
 * Students see their own scans through /student/documents/[id]. Administrators
 * have no route to these files. The bucket is private, so the file is served
 * through a one-minute signed URL and never cached.
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireRole("faculty");

  const allowed = await facultyTeachesStudent(supabase, user.id, id);
  if (!allowed) {
    return new Response("That student is not on one of your class rosters.", {
      status: 403,
    });
  }

  const docId = new URL(request.url).searchParams.get("doc") ?? "";
  if (!docId) return new Response("No document selected.", { status: 400 });

  const admin = createAdminClient();
  if (!admin) {
    return new Response("Identity storage is not configured on this server.", {
      status: 503,
    });
  }

  const { data: document } = await admin
    .from("documents")
    .select("bucket, file_path")
    .eq("id", docId)
    .eq("owner_id", id)
    .is("leave_request_id", null)
    .maybeSingle();

  if (!document?.file_path) {
    return new Response("No scan is on file for this document.", {
      status: 404,
    });
  }

  const { data: signed, error } = await admin.storage
    .from((document.bucket as string) || "documents")
    .createSignedUrl(document.file_path as string, 60);

  if (error || !signed) {
    return new Response("The file could not be opened.", { status: 403 });
  }

  return Response.redirect(signed.signedUrl, 302);
}
