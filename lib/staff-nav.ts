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
  { href: "/admin/search", label: "Search" },
  { href: "/admin/people", label: "People" },
  { href: "/admin/register", label: "Register" },
  { href: "/admin/register/bulk", label: "Bulk register" },
  { href: "/admin/classes", label: "Classes" },
  { href: "/admin/academics", label: "Academics" },
  { href: "/admin/leave", label: "Leave overview" },
  { href: "/admin/universities", label: "Universities" },
  { href: "/admin/support", label: "Support inbox" },
  { href: "/admin/announcements", label: "Announcements" },
  { href: "/admin/feedback", label: "Feedback inbox" },
  { href: "/admin/exports", label: "Exports" },
  { href: "/admin/audit", label: "Audit trail" },
  { href: "/admin/security", label: "Security" },
  { href: "/admin/ai", label: "AI monitor" },
  { href: "/admin/system", label: "System health" },
  { href: "/admin/guide", label: "Admin guide" },
];

export const adminGroups: StaffGroup[] = [
  {
    label: "Campus",
    links: [
      "/admin",
      "/admin/people",
      "/admin/register",
      "/admin/register/bulk",
      "/admin/classes",
      "/admin/academics",
      "/admin/leave",
    ],
  },
  {
    label: "Operations",
    links: [
      "/admin/support",
      "/admin/announcements",
      "/admin/feedback",
      "/admin/universities",
    ],
  },
  {
    label: "Governance",
    links: [
      "/admin/search",
      "/admin/audit",
      "/admin/exports",
      "/admin/security",
      "/admin/ai",
      "/admin/system",
      "/admin/guide",
    ],
  },
];
