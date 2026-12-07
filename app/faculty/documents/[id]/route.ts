import { requireRole } from "@/lib/auth";

/**
 * Opens one leave attachment.
 *
 * The bucket is private, so the file is never linked directly: the request goes
 * through this handler, Row Level Security decides whether the signed-in teacher
 * may see the document row at all, and only then is a one-minute signed URL
 * created. Nothing is cached and no permanent link exists.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const { supabase } = await requireRole("faculty");

  const { data: document } = await supabase
    .from("documents")
    .select("bucket, file_path, file_name")
    .eq("id", id)
    .maybeSingle();

  if (!document) {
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
