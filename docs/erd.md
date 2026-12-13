# Entity relationship diagram — deployed schema

**Prepared for:** Akibul (Design & Diagrams) · **Source of truth:** `db/schema.sql`,
`db/student-modules.sql`, `db/messaging.sql`, `db/final-support.sql`,
`db/kenza-ai-documents.sql`

Every relationship below is a real foreign key in the migrations, not a design
aspiration. Paste the Mermaid block into Overleaf with the `mermaid` package, or
into https://mermaid.live to export PNG/SVG for the report.

## Core diagram

```mermaid
erDiagram
    PROFILES ||--o{ CLASS_MEMBERS : "enrolled as student"
    CLASSES ||--o{ CLASS_MEMBERS : "has roster"
    PROFILES ||--o{ CLASSES : "teaches (faculty_id)"
    CLASSES ||--o{ SESSIONS : "scheduled sessions"
    SESSIONS ||--o{ ATTENDANCE : "one row per student"
    PROFILES ||--o{ ATTENDANCE : "marked present/late/absent"
    SESSIONS ||--o{ ATTENDANCE_FLAGS : "same device, geofence"
    CLASSES ||--o{ NOTICES : "published to"
    NOTICES ||--o{ NOTICE_READS : "read receipts"
    PROFILES ||--o{ NOTICE_READS : "student opened"
    PROFILES ||--o{ NOTIFICATIONS : "receives alerts"
    PROFILES ||--o{ LEAVE_REQUESTS : "submits leave"
    CLASSES |o--o{ LEAVE_REQUESTS : "class or all classes"
    LEAVE_REQUESTS |o--o{ DOCUMENTS : "leave evidence"
    PROFILES ||--o{ ACTIVITIES : "adds activity"
    PROFILES |o--o{ ACTIVITIES : "verified_by teacher"
    PROFILES ||--o{ DOCUMENTS : "owns files"
    CLASSES ||--o{ QUIZZES : "quiz for class"
    QUIZZES ||--o{ QUIZ_QUESTIONS : "questions and marks"
    QUIZZES ||--o{ QUIZ_ATTEMPTS : "one attempt per student"
    PROFILES ||--o{ QUIZ_ATTEMPTS : "submits answers"
    PROFILES ||--o{ AI_REQUESTS : "own AI usage log"
    PROFILES |o--o{ AUDIT_LOG : "actor of a change"
    CLASSES ||--o{ CLASS_SCHEDULE : "weekly routine"
    PROFILES ||--o{ RESULTS : "published grades"
    CLASSES ||--o{ MESSAGES : "thread per class"
    PROFILES ||--o{ MESSAGES : "student and faculty"
    PROFILES ||--o{ SUPPORT_MESSAGES : "team support chat"
```

## Tables and what they hold

| Table | Purpose | Key columns |
|---|---|---|
| `profiles` | One row per auth user; role decides the dashboard | `id`, `student_no`, `full_name`, `email`, `role`, `phone`, `avatar_url` |
| `classes` | A course section taught by one teacher | `id`, `code`, `name`, `faculty_id`, `term` |
| `class_members` | Student ↔ class roster | `class_id`, `student_id` |
| `sessions` | One attendance session; rotating code hash and 2-minute deadline | `id`, `class_id`, `starts_at`, `status`, `code_hash`, `code_expires_at`, `checkin_closes_at`, `geofence_metres` |
| `attendance` | One row per student per session; unique `(session_id, student_id)` | `session_id`, `student_id`, `status`, `method`, `device_hash`, `ip_address` |
| `attendance_flags` | Explainable warnings raised by triggers | `session_id`, `student_id`, `flag_type`, `detail` |
| `notices`| `notices` | Class notice, optional AI-assisted summary | `class_id`, `author_id`, `title`, `body`, `ai_summary`, `is_pinned` |
| `notice_reads` | Read receipt; PK `(notice_id, student_id)` | `notice_id`, `student_id`, `read_at` |
| `notifications` | In-app alerts for one user | `user_id`, `kind`, `title`, `body`, `link`, `is_read` |
| `leave_requests` | Leave with status `pending/approved/rejected/needs_info` | `student_id`, `class_id`, `type`, `from_date`, `to_date`, `status`, `review_note` |
| `activities` | Competition/workshop record, pending until verified | `student_id`, `title`, `category`, `activity_date`, `verified_by`, `verified_at` |
| `documents` | Private file or recorded identity details | `owner_id`, `leave_request_id`, `file_path`, `sha256`, `ai_status`, `ai_extract` |
| `quizzes` | Quiz with timetable and status `draft/open/closed` | `class_id`, `title`, `opens_at`, `closes_at`, `total_marks`, `status` |
| `quiz_questions` | Options and answer key, hidden from students | `quiz_id`, `prompt`, `options`, `correct_index`, `marks` |
| `quiz_attempts` | Server-scored single attempt | `quiz_id`, `student_id`, `answers`, `score`, `submitted_at` |
| `ai_requests` | Audit of every AI call | `user_id`, `kind`, `model`, `latency_ms`, `status`, `error` |
| `audit_log` | Append-only record of privileged actions | `actor_id`, `action`, `entity`, `entity_id`, `detail` |
| `class_schedule` | Weekly routine rows used by countdown and EMA | `class_id`, `weekday`, `start_time`, `end_time`, `room`, `weeks` |
| `campus_buildings` | Map markers supplied by the university | `slug`, `name`, `lat`, `lng`, `kind` |
| `results` | Published grades only; never generated | `student_id`, `semester`, `course_code`, `score`, `grade`, `published_at` |
| `course_plan` | Programme checklist per university, department and semester | `university`, `department`, `semester`, `course_code`, `credit`, `prerequisite` |
| `academic_calendar` | Official semester and holiday dates | `university`, `title`, `kind`, `starts_on`, `ends_on` |
| `messages` | Immutable student ↔ teacher thread per class | `class_id`, `student_id`, `faculty_id`, `sender_id`, `body` |
| `support_messages` | Private chat with the project team | `user_id`, `sender_id`, `body`, `read_by_user_at` |
| `rate_limit_events` | Private counter rows, function-only access | `bucket_key`, `created_at` |

## Notes a reviewer usually asks about

- **`course_plan` is programme-level**, not per student: it lists the courses of
  a degree, so the diagram has no `profiles → course_plan` edge. A student's own
  progress comes from `results` and the attendance/quiz rows.
- **`attendance_stats` is a view**, not a table: percentage = attended ÷ sessions
  actually held, so an open session never lowers a student's percentage.
- **`documents.leave_request_id` null** means an identity record (passport, visa,
  residence permit), which is why a passport is never shown as leave evidence.
- **`quiz_questions_public` is a view** that omits `correct_index`; students read
  questions through it, and `submit_quiz()` scores inside Postgres.
- **No update/delete policy** exists on `audit_log` or `messages`, which is what
  makes them immutable.
- **`rate_limit_events` has RLS enabled and no policy**, so only the
  security-definer `take_rate_limit()` function can touch it.
