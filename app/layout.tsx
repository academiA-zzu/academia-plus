import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AcademiA+ · Smart Campus Student Support",
  description:
    "Attendance, notices, leave requests and AI help for university students, faculty and administrators.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        {children}
      </body>
    </html>
  );
}
