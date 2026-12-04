import fs from "node:fs";
import path from "node:path";

/**
 * Pictures for the sign-in panel, read from public/campus at request time.
 *
 * To use real photographs of the campus, drop them into public/campus and they
 * appear automatically — no code change. Keep each file under 200 KB and use
 * WebP or JPEG. Only photographs of buildings and grounds: a picture of an
 * identifiable student on a public repository is a consent problem, not a
 * design choice.
 */
export function campusImages(): string[] {
  const dir = path.join(process.cwd(), "public", "campus");

  try {
    return fs
      .readdirSync(dir)
      .filter((file) => /\.(jpe?g|png|webp|avif)$/i.test(file))
      .sort()
      .slice(0, 6)
      .map((file) => `/campus/${file}`);
  } catch {
    return [];
  }
}
