# AcademiA+ · Student interface review

Akibul Islam Imon · Design & Diagrams · 15 December 2026

Suggested first changes for NK — mask identity numbers, correct the permit label and give each scan control a distinct accessible name. This review proposes changes only.

## Evidence and limits

Local Chromium rendering of the project’s React components with the deployed stylesheet, English text and synthetic data. Database calls, authentication and some supporting widgets were simulated. No production records were accessed or changed.

Five views at each size (390 × 844 and 1440 × 900) covered Today and Profile with and without identity records, plus Leave & documents with no requests. None of the ten renders showed page-wide horizontal scrolling. Live sign-in, upload processing, screen-reader announcements and other languages remain untested.

## 1. Mask identity numbers

**Today · High priority**  
[Source](../app/student/page.tsx) · lines 335–370

- **Finding** — With all three records present, the dashboard displayed complete sample passport, visa and permit numbers at both widths. Anyone watching a shared screen could read them.
- **Change** — Keep expiry and status visible. Mask each number except its final four characters and reserve full details for Profile.
- **Retest** — Test with and without records. No complete number should appear on Today.

## 2. Enlarge attendance guidance

**Today · Medium priority**  
[Source](../app/student/page.tsx) · lines 252–281

- **Finding** — The instruction for returning to 75% used 11 px text beside the attendance ring. It fit at 390 px, but the small type makes the next action easy to miss.
- **Change** — Place the advice below the ring on phones and try 14 px text. Keep the percentage and status together.
- **Retest** — Check above and below 75% with enlarged text and a long translation. The advice should wrap without clipping.

## 3. Distinguish permits from visas

**Profile · High priority**  
[Source](../app/student/profile/page.tsx) · lines 63–85

- **Finding** — With three document types present, the label “Visa number” appeared twice, including on the residence permit card. The field checks only whether the record is a passport.
- **Change** — Assign a label to each document type. Use “Residence permit number” on the permit card.
- **Retest** — Display all three cards. Verify each label and keep the visa entry deadline separate from permit expiry.

## 4. Let long names wrap

**Profile · Medium priority**  
[Source](../app/student/profile/page.tsx) · lines 199–228

- **Finding** — The test name needed 369 px. At phone width the header offered 220 px and clipped it. The same name fit on desktop and appeared in full in Contact.
- **Change** — Allow two lines in the header, reduce the avatar size on narrow screens and place the photo control below the name.
- **Retest** — Repeat at 390 px with enlarged text. The name and photo controls should remain readable.

## 5. Name each upload control

**Identity scans · High priority**  
[Source](../app/student/profile/ScanUpload.tsx) · lines 32–end

- **Finding** — All three identity file inputs had zero associated HTML labels and no document-specific accessible name. The code displays feedback in an ordinary paragraph.
- **Change** — Label each input by type, such as “Passport scan”. Announce success through a status region and errors through an alert.
- **Retest** — In a test environment, use keyboard and screen reader with a valid file and one over 8 MB. Each control should identify its document and announce the result once.

## 6. Link to identity scans

**Leave & documents · Medium priority**  
[Source](../app/student/leave/page.tsx) · lines 81–146

- **Finding** — The main area offers a certificate, marksheet and leave form, with no direct Profile link. Students looking for passport uploads must find Profile through navigation.
- **Change** — Above the downloads, add “Manage passport, visa and residence permit in Profile” linking to /student/profile.
- **Retest** — Follow the link at both widths and verify that identity scans stay separate from leave evidence.
