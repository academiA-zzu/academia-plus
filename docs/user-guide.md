# AcademiA+ user guide

**Owner:** Siam · **Task:** SI-6

A five-page guide for someone who has never opened the system. Each page is one
job. Screenshots marked **[SHOT n.n]** are taken by Siam on the live site; none are
invented. For a demonstration ask the team lead for a demo account and its password; never
use a real student's credentials, and never write a password in this file (the
repository is public).

---

## 1. Sign in

![The welcome screen: the wordmark, nothing else](test-evidence/user-guide/01-welcome.png)

*Figure 1.1 — the welcome screen. The whole wordmark is the door; there is no
menu and no button to look for.*

![The sign-in: university list on the left, the student credential step on the right](test-evidence/user-guide/02-signin.png)

*Figure 1.2 — Zhengzhou University chosen and the role set to Student. The
breadcrumb reads University, Role, School, Sign in.*

![Faculty choose their school before signing in](test-evidence/user-guide/03-signin-school.png)

*Figure 1.3 — the faculty school step: 38 schools with a search box.*

1. Open the live address. The welcome screen shows only the wordmark.
2. Click the wordmark (the page calls it **Enter AcademiA+**). The sign-in opens.
   Typing `/signin` on its own returns to the welcome screen by design, so use
   the wordmark.
3. On the left, choose **Zhengzhou University**. The search box filters the list,
   and each row shows the address the account must end in (`@zzu.edu.cn`).
4. On the right, choose **Student**, **Faculty** or **Administrator**. This button
   is a shortcut, not a permission: the server reads the role from the database.
5. Faculty only: choose your school (for example School of International Education).
   There are 38 schools and the same search box filters them.
6. Enter your university email (`@zzu.edu.cn`) or the student number the
   administrator registered for you, then your password. **Show** lets you check
   what you typed. Press **Sign in / Log in**. There is no public sign-up: the
   account is created by the administrator.
7. You land on the dashboard for your role. A guest who opens `/student`,
   `/faculty` or `/admin` without signing in is sent back to the sign-in.

If the password is wrong, the form says so without revealing whether the email
exists. **Forgot password** sends a one-time Supabase link; its expiry is set in
Supabase → Authentication (60 minutes by default), and the redirect URL must be
configured there before a real email arrives.

---

## 2. Take attendance (faculty)

**[SHOT 2.1]** · **[SHOT 2.2]** (screenshots to add)

1. Sign in and open **Attendance**.
2. In **Start a session** choose the class and type a topic. The location tickbox is
   optional: it saves this device's location as the classroom point, and students
   more than 150 m away are marked for review, never rejected. Press **Open session**.
3. A six-digit code appears. It rotates every 30 seconds and the whole window
   closes after two minutes.
4. Read the current code aloud, or show it on the screen. Students type it on their own page.
5. Watch the live list. A present student appears with a time; a student who was
   flagged appears with the reason (same device or outside the room).
6. At the end of the window press **Close session**. The list freezes, and the
   page keeps the code out of the closed view.
7. To correct a mark, use **Mark** or **Correct**. The change asks for a reason
   and writes an audit row with your name and the time.

The check-in code is generated on the server and only a hash is stored. A
screenshot of the code stops working after 30 seconds. A second check-in by the
same student is refused by the unique constraint.

**Student side:** open **Attendance**, type the six-digit code, allow the location
request, then press **Submit with my location**. If location is blocked, **Submit
without location** is available, but the teacher may review that check-in. One check-in is stored. The page
shows the percentage and turns red below 75 %.

---

## 3. Publish a notice (faculty)

**[SHOT 3.1]** · **[SHOT 3.2]** (screenshots to add)

1. Open **Notices**.
2. Choose the class, write a title and the notice.
3. Press **Generate summary**. Four key points appear in the editable box. The
   button uses the AI provider when a server key is configured and a rule-based
   extractor when it is not; both are labelled honestly.
4. Read every point. Rewrite or delete anything that is wrong. The edited text
   is what students will see.
5. Tick **Pin to the top of the class list** if it should stay at the top.
6. Press **Publish**.

Students see the notice newest first, pinned items on top, with the key points
under the full text. Pressing **Mark as read** under a notice writes a read row
and the badge changes from **Unread** to **Read**.

To see who has not read it, open the notice from the faculty list and press
**Who has and has not read it**. The next page lists unread students by name and
student number and shows the read time for the rest. A read row means the page
was opened; it is not proof of understanding and nothing chases the student
automatically.

---

## 4. Submit leave (student) and review it (faculty)

**[SHOT 4.1]** · **[SHOT 4.2]** (screenshots to add)

**Student**

1. Open **Leave & documents**.
2. Choose the type (medical, personal, official), the class or **all classes**,
   and the from/to dates. The end date cannot be before the start date.
3. Write a short reason.
4. Attach the evidence — PDF, JPEG or PNG, up to 10 MB. A scan or a clear
   photograph is accepted. The file is checked again on the server.
5. Press **Submit leave request**. The form clears, a green confirmation appears and
   the request shows as **Pending**. Do not press the button twice: a second request
   for the same dates is refused with a message, and a pending request can be
   cancelled with **Withdraw**.

The file is stored in the private `documents` bucket. A SHA-256 hash and a
deterministic pre-check are stored with it. Opening the file creates a signed
URL that expires in 60 seconds.

**Faculty**

1. Open **Leave**. Pending requests are at the top.
2. Open the attachment. The pre-check card shows a risk score and every reason:
   the same file uploaded before, an editor in the PDF metadata, a date outside
   the requested range, a screenshot-like file name, or missing metadata.
3. Read the reasons. A clean report is not a certificate of authenticity, and a
   flag is not proof of fraud.
4. In **Decision** choose **Approve**, **Decline** or **Ask for more**, write the
   note (required unless you approve) and press **Save decision**.
5. The student sees the decision and the note on the same page, and receives an
   in-app notification.

---

## 5. Verify an activity (faculty) and see it on the dashboard (student)

**[SHOT 5.1]** · **[SHOT 5.2]** (screenshots to add)

**Student**

1. Open **Activities**.
2. Add a title, category (academic or co-curricular), role, date and a short
   description.
3. Attach evidence if you have it (PDF, JPEG or PNG, up to 10 MB).
4. Press **Add activity**. The record shows as **Pending** and can still be
   withdrawn.

**Faculty**

1. Open **Activities**. The pending queue lists only students in your classes.
2. Read the description and open the evidence through the signed-URL route.
3. Press **Verify this activity** only if you have seen the evidence. The record
   stores your id and the time, writes an audit row and alerts the student.

**Student again:** the badge changes from **Pending** to **Verified**, and the
dashboard card counts it. A verified activity cannot be deleted by the student.

---

## Quick reference

| Need | Page |
|---|---|
| My attendance and today's class | `/student` |
| Check in with a code | `/student/attendance` |
| Notices and key points | `/student/notices` |
| Leave and private documents | `/student/leave` |
| Activities and achievements | `/student/activities` |
| Quizzes and exams | `/student/quiz` |
| Ask EMA | `/student/ema` |
| Open a session, live list | `/faculty/attendance` |
| Publish a notice, read receipts | `/faculty/notices` |
| Leave review, document pre-check | `/faculty/leave` |
| Activity verification | `/faculty/activities` |
| Users, classes, audit log | `/admin` |

---

## Test of this guide (SO4)

SO4 says a person who has never seen the system can take attendance using only
this guide. Record the trial here after it is done; do not write a result before:

| Tester (not a team member) | Date | Task given | Finished without help? | Time |
|---|---|---|---|---|
| _pending_ | _pending_ | Open a session and take attendance | _pending_ | _pending_ |
