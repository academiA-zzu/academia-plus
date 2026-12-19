/**
 * Module icons, kept free of "use client" on purpose.
 *
 * The student dashboard renders these paths inside a server component, so the
 * map and the lookup have to stay callable from the server. The shell (a client
 * component) imports them from here too.
 */
const icons: Record<string, string> = {
  "/student": "M4 10.5 12 4l8 6.5M6 9.5V20h12V9.5M10 20v-5h4v5",
  "/student/attendance":
    "M9 12.5l2 2 4-4.5M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  "/student/routine":
    "M7 3v3M17 3v3M4 9h16M5 5h14v15H5zM8 13h2M14 13h2M8 17h2M14 17h2",
  "/student/notices":
    "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  "/student/leave":
    "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h4",
  "/student/quiz":
    "M9 12l2 2 4-4M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  "/student/ema":
    "M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H9l-5 4zM8 9h8M8 12.5h5",
  "/student/results": "M4 20V11M10 20V4M16 20v-6M22 20H2",
  "/student/course-plan":
    "M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5zM4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5",
  "/student/map": "M9 21l-6-3V4l6 3 6-3 6 3v14l-6-3-6 3M9 7v14M15 4v14",
  "/student/notifications":
    "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  "/student/messages": "M4 5h16v10H9l-5 4zM8 8.5h8M8 11.5h5",
};

export function moduleIcon(href: string) {
  return icons[href] ?? icons["/student"];
}

/**
 * Icons for the staff consoles. Same drawing rules as the student set: one
 * 24 × 24 outline, 1.6 stroke, no fills.
 */
const staffIcons: Record<string, string> = {
  "/faculty": "M4 10.5 12 4l8 6.5M6 9.5V20h12V9.5M10 20v-5h4v5",
  "/faculty/classes": "M4 5h16v11H4zM9 20h6M12 16v4M8 9h8M8 12h5",
  "/faculty/attendance":
    "M9 12.5l2 2 4-4.5M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6z",
  "/faculty/notices":
    "M18 9a6 6 0 1 0-12 0c0 6-2.5 7.5-2.5 7.5h17S18 15 18 9M10.5 20.5a2 2 0 0 0 3 0",
  "/faculty/leave":
    "M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8zM14 3v5h5M9 13h6M9 17h4",
  "/faculty/at-risk": "M4 20V11M10 20V4M16 20v-6M22 20H2",
  "/faculty/messages": "M4 5h16v10H9l-5 4zM8 8.5h8M8 11.5h5",
  "/faculty/progress": "M4 17l5-5 3 3 6-7M14 8h4v4",
  "/admin": "M4 20V9l8-5 8 5v11M9 20v-6h6v6M2 20h20",
  "/admin/people":
    "M16 20v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 18.5V20M10 11.5a3.75 3.75 0 1 0 0-7.5 3.75 3.75 0 0 0 0 7.5M17 4.5a3.5 3.5 0 0 1 0 7M20 20v-1.5a3.5 3.5 0 0 0-2.5-3.35",
  "/admin/classes": "M4 5h16v11H4zM9 20h6M12 16v4M8 9h8M8 12h5",
  "/admin/audit": "M9 4h6l3 3v13H6V4zM9 4v3h6V4M9 11h6M9 14.5h6M9 18h4",
  "/admin/universities":
    "M3 20h18M5 20V9l7-4 7 4v11M9.5 20v-4.5h5V20M8 12h1M12 12h1M16 12h1",
  "/admin/search": "M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 21 21",
  "/admin/register":
    "M12 5v14M5 12h14M4 4h16v16H4z",
  "/admin/register/bulk": "M4 6h16M4 12h16M4 18h10M18 15v6M15 18h6",
  "/admin/academics": "M4 19V9M9 19V5M14 19v-7M19 19V3M2 21h20",
  "/admin/leave":
    "M7 3v3M17 3v3M4 8h16M5 6h14v15H5zM9 12h6M9 16h4",
  "/admin/support": "M4 5h16v10H9l-5 4zM8 8.5h8M8 11.5h5",
  "/admin/announcements":
    "M4 10v4h3l2 5h3l-1.5-5L18 17V5L10.5 8H4zM20 10v4",
  "/admin/feedback": "M4 5h16v11H9l-5 4zM9 9h6M9 12h4M18 15l2 3",
  "/admin/exports": "M12 4v11M8 11l4 4 4-4M5 20h14",
  "/admin/security":
    "M12 3l7 3v5.5c0 4.2-2.9 7.6-7 9.5-4.1-1.9-7-5.3-7-9.5V6zM9.5 12l2 2 3.5-4",
  "/admin/ai": "M12 3v3M12 18v3M3 12h3M18 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2M9 9h6v6H9z",
  "/admin/system":
    "M4 6h16v5H4zM4 13h16v5H4zM7 8.5h.01M7 15.5h.01M10 8.5h6M10 15.5h6",
  "/admin/guide": "M5 4h14v16H5zM9 8h6M9 12h6M9 16h4M8 4v16",
};

export function staffIcon(href: string) {
  return staffIcons[href] ?? icons["/student"];
}

export function NavIcon({
  path,
  className = "h-[18px] w-[18px]",
}: {
  path: string;
  className?: string;
}) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} shrink-0`}
    >
      <path d={path} />
    </svg>
  );
}
