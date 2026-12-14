# Evidence — leave evidence upload, 14 December 2026

**Purpose:** appendix evidence for the leave-evidence upload fix (storage policy).
**Environment:** live Supabase project (`nnlkzsbygmdiovgmfmxx`), `main` = `dc28c97`.
**Account:** demo student `kenza@zzu.edu.cn` (Kenza Fadel, demo data).
**Uploaded file:** `public/forms/leave-request.pdf`, 71 085 bytes, `application/pdf`.

## 1. Database rows (read back with the student's own token)

`leave_requests`

| id | from_date | to_date | type | status | created_at (UTC) |
| --- | --- | --- | --- | --- | --- |
| `5056bc95-628a-498d-8d72-c9e5c2962fb7` | 2026-12-21 | 2026-12-22 | medical | pending | 2026-12-14T09:27:47.365914+00:00 |

`documents`

| id | leave_request_id | bucket | file_path | file_name | mime_type | size_bytes | uploaded_at (UTC) | ai_status |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `dada2914-6791-4042-a7f8-c118c61e4745` | `5056bc95-…` | documents | `8d373686-7696-413b-ad51-4f73b263ec26/leave/1797240469052-leave-request.pdf` | leave-request.pdf | application/pdf | 71 085 | 2026-12-14T09:27:50.730197+00:00 | flagged |

Storage object in the private bucket `documents`:
`1797240469052-leave-request.pdf` — 71 085 bytes, `application/pdf`, updated 2026-12-14T09:27:50Z.

## 2. What the row proves

- The upload policy on the private `documents` bucket accepts the student's own
  `<uid>/leave/<timestamp>-<name>` path (it failed on 13 December with a
  row-level-security error).
- The `documents` metadata row is written after the object succeeds, so file and
  record cannot drift apart silently.
- `ai_status = flagged` is the SHA-256 duplicate detector reacting to the same
  PDF being re-uploaded during testing — the integrity check is live, not a stub.
- The same flow re-submitted for identical dates is refused on the server
  ("You already have a pending request for these dates…"), so the fix did not
  weaken the duplicate-date guard.

## 3. Screenshots

- `leave-form-confirmation-14dec.png` — the form after submit: fields cleared and
  the green confirmation "Request submitted. Your teacher will review it under
  'Your requests'." No name, student number or sidebar in the crop.
- `leave-upload-request-card-14dec.png` — the request card: "Medical Leave ·
  2026-12-21 → 2026-12-22", status **Pending**, attachment chip
  `leave-request.pdf · review note`, `Withdraw` available.

## 4. Cleanup

These rows existed only to produce this evidence. After the screenshots and the
rows above were captured, the leave request, its `documents` row and the storage
object were deleted, so the demo account is back to its two earlier requests
(3–5 December, approved; 9–11 December, pending). The record above is the
permanent copy.
