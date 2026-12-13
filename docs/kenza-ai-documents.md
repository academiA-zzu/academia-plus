# AI services, notice summaries and document integrity

**Owner:** Kenza · **Tasks:** KE-1, KE-4, KE-5 · **Security support:** NK-6

This note describes what is built, what is deliberately not claimed, and how to
demonstrate it without a working AI key.

---

## 1. One AI client

`lib/ai.ts` is the only place that talks to the provider.

| Rule | Implementation |
|---|---|
| Key stays on the server | `process.env.AI_API_KEY`, never imported into a client component |
| Hard timeout | `AI_TIMEOUT_MS`, default 5 000 ms, abort controller |
| One retry | a 429 or 5xx is retried once; other 4xx errors stop |
| Every call logged | `ai_requests` row with kind, model, tokens, latency, status, error |
| Honest fallback | no key or provider failure returns `status: "fallback"`; the caller answers from rules |

`askEma` (EMA) and `summariseNoticeDraft` (KE-4) both use it. EMA also has a
rule-based answer for the ten most common questions (attendance, next class,
holiday, quiz, leave, certificate, results, course plan, greeting, help).

### Rate limits

`lib/rate-limit.ts` calls `take_rate_limit(key, limit, window)` in Postgres.
The event table is private and the function is `security definer`.

| Action | Key | Limit |
|---|---|---|
| EMA question | `ai:ema:<user>` | 60 per hour |
| Notice summary | `ai:summary:<user>` | 20 per hour |
| Leave submission | `leave:<user>` | 8 per hour |
| Activity submission | `activity:<user>` | 12 per hour |
| Attendance check-in | `checkin:<user>` | 20 per 10 minutes |

If `db/kenza-ai-documents.sql` has not run, the limiter allows the action and
marks itself `degraded`; a missing limiter must not stop a demo.

---

## 2. Notice summariser (KE-4)

- The teacher writes the notice in `/faculty/notices`.
- **Generate summary** calls `summariseNoticeDraft`, which asks for four bullet
  points and parses them. A rule-based extractive summary is used when there is
  no key or the provider fails.
- The text appears in an editable box. The teacher can rewrite or delete any
  line. Pressing **Publish** stores the edited text in `notices.ai_summary`.
- It is generated once, not on every page load. Students see a card labelled
  “Key points · AI-assisted, teacher reviewed”.

The fallback (`lib/notice-summary.ts`) prefers sentences containing a date, a
room, an action or a deadline. It never adds a fact that is not in the notice.

### Demo

1. Paste a 300–400 word notice.
2. Press **Generate summary**; four points appear.
3. Edit one point, publish.
4. Open the student account: the edited point is the one shown.
5. Rename `AI_API_KEY` to `AI_API_KEY_OFF` and repeat; the rule-based summary
   still appears and the faculty message says the provider was unavailable.

---

## 3. Document integrity pre-check (KE-5)

`lib/document-integrity.ts` runs deterministic checks on leave and activity
evidence. It **never approves, rejects or authenticates** a document.

| Check | Code | What it can prove |
|---|---|---|
| Same bytes uploaded before | `duplicate_file` | SHA-256 matches another row |
| Near-identical image | `duplicate_visual` | perceptual hash is within 8 bits |
| Editor in metadata | `edited_metadata` | Producer/Creator names Photoshop, GIMP, Canva, etc. |
| Encrypted PDF | `encrypted_pdf` | metadata could not be read in full |
| Date outside leave range | `date_outside_range` | PDF creation/modification date is outside the request ± 30 days |
| Missing metadata | `metadata_missing` | common after print-to-PDF; information only |
| Screenshot-like name | `screenshot_name` | filename contains `screenshot`, `whatsapp`, etc. |
| Name not found | `name_not_verified` | no OCR was run; manual check needed |
| No image fingerprint | `no_visual_fingerprint` | the browser could not hash the image |

Risk is a display aid: `high = 45`, `warn = 20`, `info = 5`, capped at 100. The
teacher sees the flags, the reasons and the risk, then decides. The migration
`db/kenza-ai-documents.sql` adds `document_duplicate_count(sha256)`, indexes,
the activity-evidence policy and the `leave_requests` “all classes” policies.

### What is not claimed

- A seal is **not** authenticated. The report says `stamp: "not_checked"`.
- A signature is **not** verified.
- Liveness is **not** measured.
- A clean report is **not** a certificate of authenticity.

These limits are the same as `docs/document-integrity.md`, which should be read
before the viva.

### Demo

1. Submit a leave request with a PDF produced by Photoshop (`/Producer (Adobe
   Photoshop …)`): the teacher sees **Made with an image or PDF editor**.
2. Submit the same file again: **Same file already uploaded**.
3. Submit a file whose `/CreationDate` is months outside the leave dates:
   **File date is outside the leave range**.
4. In every case the teacher can still approve with a note.

The deterministic checks run without an AI key, so this demo works offline.

---

## 4. Migration

Run after the schema, student modules and Fahim's attendance/quiz migration:

```
db/schema.sql
db/student-modules.sql
db/fahim-attendance-quiz.sql
db/kenza-ai-documents.sql
```

The last file is idempotent. It adds:

- `idx_documents_sha`, `idx_documents_leave`, `idx_activities_verified`,
  `idx_ai_kind_time`;
- `ai_insert` so a user can write their own `ai_requests` row;
- `activities_faculty_review` and `documents_activity_faculty`;
- `leave_read_all_classes` and `leave_review_all_classes`;
- `notifications_teacher_insert`;
- `document_duplicate_count(text)`;
- `rate_limit_events` and `take_rate_limit(text, integer, integer)`;
- `leave_student_delete` so a pending request can be withdrawn;
- storage policies for the private `documents` bucket (owner folder, teacher
  evidence read, admin all) — added after a live browser test on 13 December
  2026 proved every upload failed with an RLS error.

---

## 5. Tests

`npm test` covers:

- PDF metadata parsing and the Photoshop producer flag;
- a clean scanned PDF at risk 0;
- duplicate-file and date-outside-range flags;
- perceptual hash Hamming distance;
- summary extraction, storage round-trip and model-output parsing;
- the migration's indexes, policies and security-definer functions.

The suite runs without a Supabase connection or an AI key.
