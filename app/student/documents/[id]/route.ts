import { requireRole } from "@/lib/auth";

/**
 * Opens one of the student's own documents (passport or visa scan).
 *
 * Same rule as the faculty route: the bucket is private, RLS decides whether
 * this account may read the row — here that means the owner only — and only
 * then is a one-minute signed URL created. No permanent link exists.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase, user } = await requireRole("student");

  const { data: document } = await supabase
    .from("documents")
    .select("bucket, file_path, file_name")
    .eq("id", id)
    .eq("owner_id", user.id)
    .maybeSingle();

  if (!document || !document.file_path) {
    return new Response("That document is not available to you.", {
      status: 404,
    });
  }

  const { data: signed, error } = await supabase.storage
    .from(document.bucket as string)
    .createSignedUrl(document.file_path as string, 60);

  if (error || !signed) {
    return new Response(
      "The file could not be opened. The storage policy may not allow this account to read it.",
      { status: 403 },
    );
  }

  return Response.redirect(signed.signedUrl, 302);
}
