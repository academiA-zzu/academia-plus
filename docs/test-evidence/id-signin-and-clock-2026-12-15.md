# ID sign-in and the header clock — 15 December 2026

Two fixes and two proofs, run against the real database from the local build
(`http://localhost:3000`). The production domain cannot be reached from this
network: `academia-plus-pi.vercel.app` resolves to a block-page IP here (see
`docs/qa-report.md`), so the live re-check is left to the mobile-data run.

## 1. The header clock no longer starts at "--:--"

Before: `components/ChinaClock.tsx` kept `now` as `null` until the effect ran, so
the first paint of every page read `--:-- CST` for a few seconds (Kenza's
OBS-01).

After: the state starts from the render instant, the server prints the real time
into the HTML, and the 30-second tick corrects it. The mismatch is already
suppressed on the element, which is why the clock may legally be a minute ahead.

Measured:

```
curl -s "http://localhost:3000/signin?u=zzu" | grep -c -- '--:--'   → 0
header after sign-in: "Tue 15 Dec · 11:39 CST"                      → no "--:--"
```

## 2. Signing in with an ID instead of an email

The sign-in form field is labelled *"Email or student / staff ID"*. The server
action resolves a roll number or staff number through the service-role client,
applies the university domain rule to the resolved address, and only then
authenticates.

Measured through the real UI (headless Chrome, dev server, real Supabase):

| Input | Result |
|---|---|
| `202480090129` (Fahim's roll number) + password | landed on `/student`, heading *"Good morning, Fahim"*, screenshot `id-signin-student.png` |
| `ZZU-SE-001` (faculty staff number) | resolved to `siam@zzu.edu.cn`, password accepted |
| `202480099999` (no such roll number) | refused — *"ID or password is incorrect."* |
| `kenza@zzu.edu.cn` + a wrong password | refused — *"Invalid login credentials"* from Supabase Auth |

The same path was also watched inside the running server while it happened:

```
[sign-in] resolved: "kenza@zzu.edu.cn"  (admin client present)
[sign-in] domain check: email domain belongs to zzu → true
```

That is the code path the deployed build uses. What the deployment still needs
is the `SUPABASE_SERVICE_ROLE_KEY` environment variable; without it the action
stops one step earlier with *"ID sign-in is not configured on this server."* —
a message that names the cause instead of failing silently. The variable is set
on Vercel and the build of `2caf02d` succeeded; the only unverified part is the
live site itself, which needs a working network.

## What this does not prove

- That the deployed instance has the key: only a request to the live domain can
  show that. The block is at DNS, not in the application.
- Faculty sign-in through the browser: the ZZU faculty route asks for the school
  first, and the automated flow for that step was not written. The three steps
  behind it (resolve, domain rule, password) were proven separately, above.
