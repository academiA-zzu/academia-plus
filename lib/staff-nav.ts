/**
 * Navigation for the two staff consoles.
 *
 * The shell takes a flat list (for the phone strip) and a grouping (for the
 * desktop rail). Keeping both in one place means the two views can never drift
 * apart, and adding a screen is one line here.
 */
import type { StaffGroup, StaffLink } from "@/components/StaffShell";

export const facultyLinks: StaffLink[] = [
  { href: "/faculty", label: "Today" },
  { href: "/faculty/classes", label: "Classes" },
  { href: "/faculty/attendance", label: "Attendance" },
  { href: "/faculty/quizzes", label: "Quizzes" },
  { href: "/faculty/progress", label: "Progress" },
  { href: "/faculty/messages", label: "Messages" },
  { href: "/faculty/notices", label: "Notices" },
  { href: "/faculty/activities", label: "Activities" },
  { href: "/faculty/leave", label: "Leave" },
  { href: "/faculty/at-risk", label: "At risk" },
];

export const facultyGroups: StaffGroup[] = [
  {
    label: "Teaching",
    links: [
      "/faculty",
      "/faculty/classes",
      "/faculty/attendance",
      "/faculty/quizzes",
      "/faculty/progress",
    ],
  },
  {
    label: "Students",
    links: [
      "/faculty/messages",
      "/faculty/notices",
      "/faculty/activities",
      "/faculty/leave",
      "/faculty/at-risk",
    ],
  },
];

export const adminLinks: StaffLink[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/people", label: "People" },
  { href: "/admin/register", label: "Register" },
  { href: "/admin/classes", label: "Classes" },
  { href: "/admin/universities", label: "Universities" },
  { href: "/admin/audit", label: "Audit trail" },
  { href: "/admin/support", label: "Support chat" },
];

export const adminGroups: StaffGroup[] = [
  {
    label: "Campus",
    links: ["/admin", "/admin/people", "/admin/register", "/admin/classes"],
  },
  {
    label: "Governance",
    links: ["/admin/universities", "/admin/audit", "/admin/support"],
  },
];
