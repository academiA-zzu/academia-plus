/**
 * Release switches for features that exist in the code but are not part of
 * release 1.0.
 *
 * FACE_CHECK_ENABLED — the on-device face-similarity check (FaceCheck.tsx).
 * SRS v6.0 keeps face recognition outside release 1.0, so the "Submit with face
 * check + location" button is hidden. The component and the server-side
 * face state handling are untouched; set this to true to show it again.
 */
export const FACE_CHECK_ENABLED = false;
