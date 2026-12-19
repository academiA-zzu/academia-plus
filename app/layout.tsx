import type { Metadata, Viewport } from "next";
import "./globals.css";
import { getLocale } from "@/lib/locale";
import { localeMeta } from "@/lib/i18n";
import { LocaleProvider } from "@/components/LocaleProvider";
import { ContactWidget } from "@/components/ContactWidget";

export const metadata: Metadata = {
  title: "AcademiA+ · Smart Campus Student Support",
  description:
    "Attendance, notices, leave requests and AI help for university students, faculty and administrators.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#0b4a8f",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const locale = await getLocale();

  return (
    <html lang={locale} dir={localeMeta[locale].dir}>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <LocaleProvider initial={locale}>
          {children}
          {/* Inside the provider: the support panel is translated too, and a
              client component outside it has no locale to read. */}
          <ContactWidget />
        </LocaleProvider>
      </body>
    </html>
  );
}
