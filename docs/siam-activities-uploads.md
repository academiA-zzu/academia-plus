# Activities, leave evidence and private uploads

**Owner:** Siam · **Tasks:** SI-3, SI-4, SI-5 · **Support:** Kenza (integrity checks)

This note covers the three screens that share the private `documents` bucket:
leave evidence, activity evidence and the student's own identity scans.

---

## 1. Leave request — full round trip

1. Student opens **Leave & documents**, chooses dates, type, class (or “all
   classes”), writes a reason and attaches PDF/JPEG/PNG up to 10 MB.
2. `submitLeave` checks the dates and reason on the server.
3. The leave row is inserted with status `pending`.
4. If a file is attached:
   - type and size are checked again on the server;
   - SHA-256 is computed and compared with `document_duplicate_count`;
   - PDF metadata and date checks run (`lib/document-integrity.ts`);
   - the file is uploaded to `documents/leave/<user>/<timestamp>-<name>`;
   - a `documents` row stores path, MIME, size, SHA-256, `ai_status` and the
     integrity report in `ai_extract`.
5. Faculty see the request in **Leave**, with the attachment and the
   pre-check reasons. They choose **Approve**, **Decline** or **Ask for more**
   and may add a note.
6. The student sees the status and note on the same page.

If the upload fails, the action returns a readable message. It does not pretend
the evidence was stored.

### Validation rules

| Rule | Where |
|---|---|
| End date cannot be before start date | client and server |
| Reason at least 5 characters | server |
| PDF, JPEG or PNG only | client and server (`lib/uploads.ts`, magic-byte check) |
| 10 MB maximum | client and server |
| Large phone photo | downscaled in the browser (`lib/image-compress.ts`) before upload |
| One row per submission? | no — a student may submit several requests |
| Duplicate file | flagged, not silently refused |

---

## 2. Activity records

1. Student opens **Activities**, adds title, category, role, date, description
   and optional evidence.
2. The activity is inserted as pending (`verified_at` null).
3. Evidence follows the same upload and integrity path; its `documents` row
   carries `ai_extract.activity_id`.
4. The teacher opens **Activities**, sees the pending queue and opens evidence
   through `/faculty/documents/[id]` (60-second signed URL).
5. **Verify this activity** stores `verified_by` and `verified_at`, writes an
   audit row and alerts the student.
6. The student dashboard and the Activities page show the verified badge.

A verified activity cannot be deleted by the student. A pending one can be
withdrawn; the action removes the evidence row and the stored file.

### Why a teacher, not the system

The system can check that a file exists, is the right type and is not a
duplicate. It cannot know whether the student actually attended the event. The
teacher's name on the record is the human decision.

---

## 3. Private file upload

- Bucket: `documents`, **private**.
- Path: `<user-id>/leave/…` or `<user-id>/activity/…` — the first folder is the
  owner's auth uid, which is what the storage policy checks.
- File names are sanitised; the client name is never used as the path.
- `upsert` is false, so two students can never overwrite each other.
- SHA-256 is stored in `documents.sha256`; the index is added by
  `db/kenza-ai-documents.sql`.
- A perceptual hash is computed in the browser for JPEG/PNG and stored in
  `ai_extract.integrity.perceptual_hash`; near-duplicates are flagged.
- Opening a file always goes through a route that creates a 60-second signed
  URL after RLS has allowed the row.

### Storage setup (SQL, included in the migration)

`db/kenza-ai-documents.sql` section 9 creates the private `documents` bucket if
needed and adds the object policies: owner read/write inside their own
`<auth.uid()>/…` folder, teacher read for evidence of students on their rosters,
and administrator full access. Run that file once; no dashboard clicking is
required. Never make the bucket public — a copied URL must expire after one
minute.

---

## 4. Demo script

| Step | Show |
|---|---|
| 1 | Student submits leave with a PDF; request appears as pending |
| 2 | Faculty opens Leave; attachment and pre-check card are visible |
| 3 | Teacher approves with a note; student page shows approved |
| 4 | Student adds an activity with a certificate; faculty sees it pending |
| 5 | Teacher verifies; student sees the badge change |
| 6 | Open the file, copy the signed URL, wait 60 seconds, reload: it stops working |

---

## 5. Tests and evidence

- `npm test` — 101 tests in 10 files (17 December 2026), including document
  metadata, duplicate flags, upload magic-byte checks and the notice summary.
- `npm run typecheck` — no type errors.
- `npm run build` — all routes compile, including `/student/activities`,
  `/faculty/activities`, `/faculty/notices/[id]`.
- The upload path requires the live Supabase bucket; it cannot be proven by a
  unit test alone. Record one screenshot of a submitted request with its
  attachment for the report.
