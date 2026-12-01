# Document integrity pre-check — design and limits

**Requirement:** FR-16 — a student uploads a supporting document (medical certificate,
official letter); the system pre-checks it and flags anything suspicious; **a human decides.**

This note exists because the tempting version of this feature is not achievable, and claiming
it in a viva ends badly.

---

## 1. What we will not claim

| Claim | Why it is not honest |
|---|---|
| "AI detects a fake stamp" | Authenticating a seal needs the original, calibrated colour, ink or UV analysis, and a register of genuine seals. A vision model describes what it sees; it cannot verify authenticity. A colour photocopy of a real seal would pass. |
| "AI detects a forged signature" | Same reason, plus handwriting needs a trained forensic examiner, not a general model. |
| "AI decides the document is genuine" | Any confident wrong answer on a medical document is a serious harm. The model has no legal standing. |
| "Cameras can be fooled less" | Not part of this project at all. |

**The honest framing:** we make forgery *harder and more visible*. We do not certify documents.

---

## 2. What we do check

Five checks. Four of them are deterministic — they either match or they do not — so they can be
explained to an examiner without hand-waving.

### Check 1 · Duplicate file — exact

Hash the uploaded bytes with SHA-256 and store it in `documents.sha256` (column already exists).
If the same hash appears for a different student, flag `duplicate_file`.

- **Catches:** one certificate submitted by several students; the same file resubmitted.
- **Effort:** ~30 min. The column is already in the schema.
- **False positive:** two students genuinely sharing one clinic visit — the flag asks, it does not accuse.

### Check 2 · Duplicate file — near

Compute a 64-bit perceptual hash (dHash) of the image. Two images whose hashes differ by fewer
than 5 bits are the same picture, even after cropping, resizing, rotating slightly or
brightening.

- **Catches:** the same certificate re-photographed on another phone, cropped, or screenshotted.
- **Effort:** ~3 h (`sharp` to decode, ~30 lines for dHash, Hamming distance in SQL or JS).
- **Storage:** the 64-bit value goes into `documents.ai_extract->>'phash'`, so no schema change is
  needed. `documents.sha256` already exists for check 1.
- **Guard:** only compare images with enough edge density, otherwise two blank scans collide.

### Check 3 · Metadata forensics — the strongest cheap signal

Read the file's own metadata, on our server, without opening the picture for a human.

| Signal | Meaning |
|---|---|
| PDF `Producer` / `Creator` is Photoshop, Illustrator, Canva, GIMP, Paint | the file was edited, not scanned |
| Modification date later than creation date by more than a day | edited after being created |
| Image has no EXIF at all | a "photo of a paper" taken by a phone always has EXIF; a screenshot or an export has none |
| `Software` tag says Screenshot / Snipping Tool / Preview | it is a screenshot, not a document |
| Page count 1 but a medical certificate is expected to be 1–2 | weak, informational only |

- **Catches:** digital fabrication and heavy editing. This is real forensics, not AI.
- **Effort:** ~2 h (`pdf-lib` for PDF metadata, `exifr` for images).
- **Note:** printing and re-scanning a forged document defeats this check. Say so.

### Check 4 · Content consistency — where the AI actually helps

Extract the text (PDF text layer, or OCR), then compare it with the leave request using rules:

| Rule | Flag when |
|---|---|
| Dates inside the document vs requested leave dates | no overlap within ±1 day |
| Patient or addressee name vs student name | no reasonable match |
| Document date | in the future, or older than 30 days |
| Issuer | clinic or office name missing, or not in the known list |

The model's only job is to **extract the fields**. The comparison is arithmetic, so the result
is reproducible and the teacher can check it by hand.

- **Effort:** ~4 h.
- **Failure mode:** poor photo quality → extraction is empty → we say "could not read", never
  "looks fine".

### Check 5 · Stamp presence — not authenticity

One question to the vision model: *is there a visible official stamp, and is it legible?*

We record `stamp_present` and `stamp_legible`. We never record "stamp is genuine", because we
cannot know that.

- **Effort:** ~1 h, part of the same call as check 4.
- **Stated limit:** a photocopy of a real stamp passes this check. It proves a stamp was
  photographed, nothing more.

---

## 3. Risk score and what the teacher sees

Each check contributes a weight; the sum is 0–100.

| Result | Shown as |
|---|---|
| 0–29 | **Looks consistent** — green |
| 30–59 | **Check these items** — amber, with the list |
| 60–100 | **Needs attention** — red, with the list |

The teacher sees the reasons, not just the colour, and always gets three buttons:
**Approve · Reject · Ask for a clearer copy.**

The system never approves, never rejects, and never changes a status by itself.

---

## 4. Privacy

Checks 1, 2, 3 and 5-presence run **on our own server**. The document image is never sent to a
third party.

Only check 4 (text extraction) may call the AI provider, and only if the faculty advisor approves
sending medical documents to that provider. If approval is not given, use a local OCR pass or skip
check 4 and say so in the interface: *"content not read — checked for duplicates and editing only."*

Storage is a private bucket, served through a signed URL that expires in 60 seconds.

---

## 5. What to say in the viva

> "We do not claim to authenticate a stamp. That needs the physical original and a register of
> genuine seals, and no vision model can do it. What we built is a pre-check with five signals:
> an exact file hash, a perceptual hash for re-photographed copies, metadata forensics that
> reveals editing software, a date and name consistency check, and a presence check for the
> stamp. Four of the five are deterministic, so the teacher can verify each one by hand. The
> output is a flag with reasons, and a human always decides."

That answer survives cross-examination. "The AI detects fake stamps" does not.

---

## 6. Work breakdown (Kenza)

| Item | Hours |
|---|---|
| KE-5a · SHA-256 duplicate + metadata forensics | 4 |
| KE-5b · Perceptual hash near-duplicate | 3 |
| KE-5c · Date, name and issuer consistency rules | 4 |
| KE-5d · Risk score, reasons list and teacher decision UI | 2 |
| **Total** | **13** |

Funded by dropping the attendance risk prediction (4 h) and trimming QA execution from 9 h to
6 h. Kenza's total stays at 48 hours.
