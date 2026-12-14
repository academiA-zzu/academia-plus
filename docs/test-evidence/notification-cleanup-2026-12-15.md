# Notification cleanup — 15 December 2026

Kenza Fadel's QA run on 15 December reported three defects on the Alerts page
(DEF-01, DEF-02, DEF-03 in her report). Two of them were stale rows left behind
by earlier test cleanup, and one was a real counting bug.

## 1. Stale rows (DEF-01, DEF-02)

The Alerts page reads `notifications`; the Leave page reads `leave_requests`;
the Messages page reads `messages`. Earlier test cleanups deleted leave requests
and messages but not the notifications that pointed at them, so the alert list
kept advertising records that no longer existed.

Measured before the cleanup:

| Table | Rows |
|---|---|
| `notifications` | 9 (7 "Leave request submitted", 1 "New message from Asibur Rahman Siam", 1 support notice) |
| `leave_requests` | 4 — Kenza 3–5 Dec approved, Kenza 9–11 Dec pending, Fahim 14–16 Dec pending, Fahim 17–18 Dec pending |
| `messages` | 0 |
| `support_messages` | 0 |

So every one of the nine notifications pointed at a row that had already been
deleted, and Kenza's "8 unread" was exactly 7 leave notices plus 1 message
notice. The leave requests themselves were intact — the Leave page was right,
the Alerts page was reading old mail.

Cleanup: all nine `notifications` rows deleted with the service-role client
(`DELETE /rest/v1/notifications`). `leave_requests`, `messages` and every other
table were left untouched — the four leave rows listed above are still there
after the delete.

**Rule for future cleanups:** when a test row in `leave_requests`, `messages` or
`support_messages` is deleted, delete the matching `notifications` rows in the
same cleanup. Notifications carry a `link`, not a foreign key, so the database
cannot do it automatically.

## 2. The counting bug (DEF-03)

`app/student/page.tsx` asked for the unread total with

```ts
supabase
  .from("notifications")
  .select("id", { count: "exact", head: true })
  .eq("user_id", user.id)
  .eq("is_read", false)
```

and then read the result from `data`. With `head: true` there is no body: the
number arrives in `count`, so `data` is always `null` and the Today card showed
**0 unread alerts** no matter how many there were. The Alerts page counted the
rows it had fetched, which is why the two disagree.

Fixed by reading `count` (`{ count: unreadAlerts }`) and printing
`unreadAlerts ?? 0`. The other `head: true` counts in the codebase
(`app/admin/page.tsx`, `lib/messaging.ts`, `lib/messaging-actions.ts`) already
read `count` and were correct.

## 3. What a re-test should now show

1. Today card **Unread alerts** equals the badge on Alerts (`0 unread` while the
   list is empty).
2. Alerts is either empty with its explained empty state, or lists only events
   that still exist.
3. Submitting a new leave request adds exactly one alert, and that request is
   visible in Leave > "Your requests" — the alert and the record now agree.
