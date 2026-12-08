/**
 * Downscale a large photograph before upload.
 *
 * A modern phone photo is often 4–8 MB, which is close to the 10 MB server
 * limit once a scan has several pages. The browser can re-encode a JPEG or PNG
 * to a smaller JPEG without a library. The server still validates the real file
 * signature, so this is a convenience, not the security boundary.
 *
 * PDFs and already-small images are returned untouched.
 */
export async function compressImage(
  file: File,
  maxSide = 1600,
  quality = 0.82,
): Promise<File> {
  if (typeof document === "undefined") return file;
  if (!/^image\/(jpeg|png)$/i.test(file.type)) return file;
  if (file.size <= 1.5 * 1024 * 1024) return file;

  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
    const width = Math.max(1, Math.round(bitmap.width * scale));
    const height = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return file;

    context.drawImage(bitmap, 0, 0, width, height);
    bitmap.close?.();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    );
    if (!blob || blob.size >= file.size) return file;

    const name = file.name.replace(/\.[^.]+$/, "") + ".jpg";
    return new File([blob], name, {
      type: "image/jpeg",
      lastModified: Date.now(),
    });
  } catch {
    // An unsupported codec or a blocked canvas: the original file is still
    // validated by the server, so upload it unchanged.
    return file;
  }
}
