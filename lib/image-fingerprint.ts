/**
 * A perceptual (average) hash for an uploaded image.
 *
 * The 8×8 grey thumbnail is reduced to 64 bits: one bit per pixel, set when
 * the pixel is brighter than the average. A crop or a re-photograph changes a
 * few bits, not all of them, so the server can compare two fingerprints with a
 * Hamming distance.
 *
 * This runs in the browser because decoding an image needs a canvas. It is a
 * duplicate-check aid, not proof that two documents are the same.
 */
export async function imageFingerprint(file: File): Promise<string | null> {
  if (typeof document === "undefined") return null;
  if (!/^image\/(jpeg|png)$/i.test(file.type)) return null;

  try {
    const bitmap = await createImageBitmap(file);
    const canvas = document.createElement("canvas");
    const size = 8;
    canvas.width = size;
    canvas.height = size;
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;

    context.drawImage(bitmap, 0, 0, size, size);
    bitmap.close?.();

    const { data } = context.getImageData(0, 0, size, size);
    const grey: number[] = [];
    for (let index = 0; index < data.length; index += 4) {
      grey.push(
        0.299 * data[index] +
          0.587 * data[index + 1] +
          0.114 * data[index + 2],
      );
    }
    const average = grey.reduce((sum, value) => sum + value, 0) / grey.length;

    let bits = "";
    for (const value of grey) bits += value >= average ? "1" : "0";
    return BigInt(`0b${bits}`).toString(16).padStart(16, "0");
  } catch {
    return null;
  }
}
