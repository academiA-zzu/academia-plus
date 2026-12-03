# AcademiA+ — Delivery Plan (v1.0)

**System:** AcademiA+ — Smart Campus Student Support System
**Course:** Software Project Management (Dr. Hussain)
**Team (5):** Nakhkhottro Mustafi (PM) · Asibur Rahman Siam · Kenza Fadel · Fahim MD Furkan Ahamed · Akibul Islam Imon
**Window:** 25 November → 20 December 2026 (25 days)
**Build:** Responsive web app (PWA), deployed on Vercel, Supabase backend

---

## 1. What we are building

A single web platform with three roles — **student, faculty, administrator** — that replaces
manual attendance, chat-group notices, scattered activity records and paper leave forms, and
adds AI help where it saves real time.

One system, one name, one database. Nothing about AcademiA+ changes between courses.

---

## 2. Full feature list

`FR-01`–`FR-14` keep the identifiers already fixed in the SRS. `FR-15` and `FR-16` are
additions agreed during the build; FRS version 2.1 already carries them, and **the SRS must be
brought to version 1.1**, otherwise the two courses disagree.

### 2.1 Core

| ID | Feature | Owner | Week |
|---|---|---|---|
| FR-01 | Role-based login — student / faculty / admin, server-enforced | NK | 1 |
| FR-02 | Faculty publish announcements to a class | Siam | 2 |
| FR-03 | Attendance per session, percentage calculated automatically | Fahim | 2 |
| FR-04 | Automatic alert below **75 %** | Fahim | 2 |
| FR-05 | Academic and co-curricular activity records | Siam | 2 |
| FR-08 | Student dashboard — attendance, notices, activities | Akib | 2 |
| FR-09 | Faculty class-wide reports + at-risk list | Akib | 2 |
| FR-10 | Digital leave / permission requests | Siam | 2 |
| FR-11 | Read receipts for announcements | Siam | 2 |
| FR-13 | Accessible from outside China and inside it | NK | 3 |

### 2.2 AI

| ID | Feature | Owner | Week |
|---|---|---|---|
| FR-06 | EMA — natural-language answers from the class database, ≤ 5 s | Kenza | 3 |
| FR-07 | Notice summariser — 3–4 key points | Kenza | 3 |
| FR-12 | Attendance risk prediction (student trending below 75 %) | — | v2.0 | Deferred 1 Dec: the same percentage is already on the faculty dashboard |

### 2.3 Extended

| ID | Feature | Owner | Week | Note |
|---|---|---|---|---|
| FR-14 | Online quizzes / exams + teacher document verification | Fahim | 3–4 | Last priority, cut if testing slips |
| FR-15 | Secure attendance session — rotating 6-digit code, 2-minute window, one record per student, device + IP log | Fahim | 2 | Anti-proxy |
| FR-16 | Document integrity pre-check — hash, perceptual hash, metadata, date/name consistency, stamp presence; flags with reasons, teacher decides | Kenza | 3 | Never certifies a stamp as genuine |

### 2.4 Non-functional

| ID | Requirement |
|---|---|
| NFR-01 | EMA responds within 5 seconds, else rule-based fallback |
| NFR-02 | Passwords hashed; no plain-text secrets in the repo |
| NFR-03 | Student data visible only to the student, their faculty, admin |
| NFR-04 | 99 % availability during academic hours |
| NFR-05 | Faculty usable with no training |
| NFR-06 | 10 classes / 500+ students without slowdown |
| NFR-07 | Works on desktop and mobile browsers |

---

## 3. Honest note on "students cannot cheat"

100 % cheat-proof attendance is **not achievable**. Proxy attendance (a friend marking for you)
is a social problem, not a software one — the friend can always type your code.

What this build does instead: makes cheating **hard** and **visible**.

1. Teacher opens a session → a 6-digit code appears on the projector
2. The code **rotates every 30 s** and the whole window closes in **2 minutes**
3. Server rejects an expired code; a screenshot is useless
4. One attendance record per student per session — no duplicates
5. Timestamp, device hash and IP are logged
6. Teacher sees a live list; three students on one device raises a flag

Say this in the viva exactly like that. It is the defensible answer.

---

## 4. Team — equal responsibility

Each person owns **one complete vertical**: database → API → UI → tests. Nobody waits for
anybody. Estimated load is equal at **48 hours each** (240 hours in total) — see
`WORK_ASSIGNMENT.md` for the per-task breakdown.

| Person | Owns | Delivers | Cross-duty |
|---|---|---|---|
| **NK** | Auth, roles, deployment | Login, 3 roles, session, route protection, Vercel + CI, Supabase owner | Project manager, review Fahim |
| **Fahim** | Attendance engine | Sessions, %, 75 % alert, rotating code, duplicate block, device log, quizzes | Review Siam |
| **Siam** | Notices, forms, uploads | Announcements, read receipts, activity records, leave requests, file upload | Documentation lead, review Akib |
| **Kenza** | AI services + QA | EMA, summariser, document integrity pre-check, test plan execution | QA gate before every merge to `main` |
| **Akib** | Design + dashboards | Design system, ZZU branding, student/faculty/admin screens, landing page | Review Kenza |

**Shared, nobody owns alone:** database schema (frozen 26 Nov), seed data, demo script.

---

## 5. Timeline — 25 November → 20 December

### Week 1 · 25–30 Nov — Foundation

| Date | Work | Who |
|---|---|---|
| 25 | GitHub org + repo, branch rules, Supabase project, API contract draft | NK |
| 26 | **Schema frozen** + seed data (1 class, 70 students, 1 faculty) | NK + all |
| 27 | Auth + roles + app shell + first deploy to Vercel | NK |
| 28–29 | Design system, tokens, component library, dashboard skeletons | Akib |
| 30 | Everyone can log in as each role on the live URL | all |

**Milestone M1 — 30 Nov:** live URL, three roles, empty dashboards, schema frozen.

### Week 2 · 1–7 Dec — Core modules

| Module | Work | Who |
|---|---|---|
| Attendance | Sessions, percentage, 75 % alert, rotating code, live list | Fahim |
| Notices | Publish, display, read receipts, activity records | Siam |
| Forms | Leave requests, document upload (no AI yet) | Siam |
| Dashboards | Student, faculty, admin screens wired to real data | Akib |
| Platform | Route guards, error states, loading states | NK |

**Milestone M2 — 7 Dec:** the whole manual workflow works end-to-end for one real class.

### Week 3 · 8–14 Dec — AI + reports

| Work | Who |
|---|---|
| EMA chatbot over the class database, 5 s timeout, fallback | Kenza |
| Notice summariser | Kenza |
| Document integrity pre-check (hash, perceptual hash, metadata, consistency, stamp presence) | Kenza |
| Faculty reports, at-risk list, admin overview | Akib |
| Remote-access check (China / outside) | NK |

**Milestone M3 — 14 Dec:** every feature is live, each AI feature has a working fallback.

### Week 4 · 15–20 Dec — Hardening + delivery

| Date | Work | Who |
|---|---|---|
| 15 | Full test pass (functional + role permissions + mobile) | Kenza |
| 16 | Security: RLS audit, secrets, signed URLs, rate limits | NK |
| 17 | Performance: indexes, query review, page weight | Fahim |
| 18 | Bug fixes, UI polish, accessibility | all |
| 19 | Demo script, screenshots, 2-minute backup video | NK + Akib |
| 20 | Final report, PDF, submission | Siam + NK |

**Milestone M4 — 20 Dec:** submitted, demo rehearsed, backup video recorded.

---

## 6. Database — everyone's information in one place

PostgreSQL on Supabase. 17 tables plus one view, grouped by purpose. Full DDL in
`db/schema.sql`; demo rows in `db/seed.sql`.

### 6.1 Identity and structure

| Table | Holds | Owner |
|---|---|---|
| `profiles` | Every person: name, student/staff number, email, role, phone, avatar, department | NK |
| `classes` | Class code, name, department, semester, faculty in charge | NK |
| `class_members` | Which student is in which class (enrolment) | NK |

### 6.2 Attendance

| Table | Holds | Owner |
|---|---|---|
| `sessions` | Each class meeting: date, topic, open/closed, current code, code expiry | Fahim |
| `attendance` | One row per student per session: present / late / absent / excused, method, timestamp, device hash, IP | Fahim |
| `attendance_stats` (view) | Per student per class: held, attended, percentage | Fahim |
| `attendance_flags` | Suspicious patterns: same device, impossible travel, code reuse | Fahim |

### 6.3 Communication

| Table | Holds | Owner |
|---|---|---|
| `notices` | Announcements: title, body, AI summary, pinned, author, class | Siam |
| `notice_reads` | Who read which notice, when → the read-receipt data | Siam |
| `notifications` | In-app notification queue | Siam |

### 6.4 Student records

| Table | Holds | Owner |
|---|---|---|
| `activities` | Academic and co-curricular participation, with evidence file | Siam |
| `leave_requests` | Type, dates, reason, status, reviewer, decision time | Siam |
| `documents` | Uploaded files: private path, MIME, size, AI status, AI extraction | Kenza |

### 6.5 Assessment

| Table | Holds | Owner |
|---|---|---|
| `quizzes` | Quiz / exam definition, class, open and close time | Fahim |
| `quiz_questions` | Question, options, correct answer, marks | Fahim |
| `quiz_attempts` | Student attempt: answers, score, submitted time | Fahim |

### 6.6 AI and audit

| Table | Holds | Owner |
|---|---|---|
| `ai_requests` | Every AI call: kind, user, token counts, latency, status, error | Kenza |
| `audit_log` | Every sensitive change: who, what, before, after, when | NK |

### 6.7 Access rules (not a table — the rule that makes it safe)

Row Level Security is enabled on **every** table:

- a student reads only their own rows
- a faculty member reads only rows for their classes
- an administrator reads everything
- nobody reads `documents` without a signed URL
- `audit_log` is append-only; no role can delete from it

---

## 7. Budget

Two paths. Start on free tiers; the paid column is the contingency, not the plan.

### 7.1 Free path (what we actually intend)

| Item | Plan | Cost |
|---|---|---|
| GitHub Organization + repo | Free | $0 |
| Vercel Hobby (hosting) | Free, 10 s function timeout | $0 |
| Supabase Free (DB + auth + storage) | 500 MB DB, 1 GB files | $0 |
| AI API (DeepSeek or Gemini) | Development + demo volume | ~$2–5 |
| Domain name | Optional; Vercel subdomain is free | $0–12 / year |
| Design tools | Figma free, open-source icons | $0 |
| **Total** | | **≈ $2–17** |

### 7.2 Contingency (only if a limit is hit)

| Trigger | Upgrade | Approx. cost |
|---|---|---|
| Function takes > 10 s | Vercel Pro | ~$20 / month |
| Database or storage full | Supabase Pro | ~$25 / month |
| AI volume grows | pay-as-you-go tokens | few $ |

> **These are published list prices at the time of planning. Confirm them on the provider's
> pricing page before writing a figure into the proposal.** Do not quote a number to
> Dr. Hussain that has not been checked that day.

### 7.3 Cost control rules

1. Never commit an API key — server-side env vars only
2. Cache the AI summary per notice; do not re-summarise on every page load
3. Compress uploaded files client-side before upload
4. Cap AI calls per user per day (rate limit in `ai_requests`)
5. One Supabase project, one region — no duplicates

---

## 8. Repository and workflow

```
academia-plus/
├── app/                 # routes and pages
│   ├── (auth)/login
│   ├── student/
│   ├── faculty/
│   └── admin/
├── components/          # design system, owned by Akib
├── lib/
│   ├── supabase/        # client + server helpers
│   ├── ai/              # EMA, summariser, doc check  (Kenza)
│   └── attendance/      # engine, code rotation      (Fahim)
├── db/
│   ├── schema.sql
│   └── seed.sql
└── docs/                # SPM + SRE deliverables
```

**Rules**

1. One branch per person: `nk/auth`, `siam/notices`, `fahim/attendance`, `kenza/ai`, `akib/ui`
2. `main` is protected — Pull Request only, one reviewer
3. `main` must always run — never merge broken code
4. One GitHub issue per WBS work package
5. Standup: 10 minutes, every night, 9 PM

---

## 9. Demo plan (10 minutes)

Two browsers side by side — teacher on the left, student on the right.

| Time | Show |
|---|---|
| 0:00 | Landing page — ZZU branding, AcademiA+ |
| 0:40 | Teacher login → opens a session → rotating code on screen |
| 1:30 | Student login → enters code → marked present |
| 2:00 | Teacher live list — student appears instantly |
| 2:40 | Student attendance at 74 % → red alert |
| 3:30 | Teacher posts a notice → student reads it → read receipt turns green |
| 4:30 | Student submits leave + medical document → AI flags the date mismatch → teacher decides |
| 6:00 | Student asks EMA "how many classes can I miss?" → correct answer from the database |
| 7:00 | Faculty report — who is at risk, sorted |
| 8:00 | Admin — roles, audit log, one student's full record |
| 9:00 | Mobile view on a phone |
| 9:40 | Backup video if the network fails |

---

## 10. Risks

| Risk | Impact | Mitigation |
|---|---|---|
| AI API outage during demo | Two features stop | Rule-based fallback, tested by disabling the key |
| Free-tier limit hit | App stops | Monitor usage; contingency budget ready |
| Integration week goes badly | Everything slips | Schema frozen on day 2; daily merges, never a big-bang merge |
| One person falls behind | Module missing | Each module has a named backup reviewer who has read the code |
| Medical documents = sensitive | Policy problem | Private bucket, teacher decides, ask Dr. Hussain before sending to AI |
| Scope creep in week 3 | Nothing finishes | Any new feature goes to a v2.0 list — no exceptions |

---

## 11. Definition of done

A module is DONE only when:

- it works on the live URL, not just locally
- it has a database row proving it ran
- role permissions are tested from all three accounts
- no console error, no `TODO` left in the committed code
- a second person has reviewed the PR
- it appears in the demo script

---

## 12. Version 2.0 backlog

Ideas raised during the build go here, not into v1.0. Each carries an estimate and a
requirement id, so nothing is silently dropped.

| Item | Requirement | Hours | Note |
|---|---|---|---|
| Campus wayfinder — gate → building search → walking route | FR-W06 | 10 | `docs/campus-wayfinder.md`; needs surveyed coordinates and a GCJ-02-aware tile provider |
| Passkey / WebAuthn login | FR-W05 | 6 | Authenticates the device, not the person in the room |
| Attendance risk prediction | FR-12 | 4 | The same percentage is already on the faculty dashboard |
| Native mobile application | FR-W02 | — | A PWA covers install-free use |

## 13. Immediate next actions

1. **Today** — create GitHub org `academiA-zzu`, private repo, add all five as owners
2. **Today** — create the Supabase project; nobody but NK holds the keys
3. **Tomorrow** — run `db/schema.sql` in the Supabase SQL editor, then `db/seed.sql`
4. **Then** — each person creates their branch and starts their week-1 task from section 5
