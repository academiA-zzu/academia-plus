import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

export default async function NotFound() {
  const locale = await getLocale();
  const t = (source: string) => translate(locale, source);

  return (
    <main className="app-canvas flex min-h-screen items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg rounded-2xl border border-[#e3e8f1] bg-white p-6 text-center shadow-[0_1px_2px_rgba(15,23,42,0.04),0_24px_54px_-34px_rgba(15,23,42,0.4)] sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#2563eb] to-[#0b3b9e] text-[14px] font-bold text-white shadow-[0_10px_22px_-12px_rgba(29,78,216,0.9)]" dir="ltr">
          A+
        </div>
        <p className="mt-5 text-[52px] font-semibold leading-none tracking-[-0.05em] text-[#dbe4f0]">
          404
        </p>
        <h1 className="mt-3 text-[20px] font-semibold tracking-[-0.02em] text-[#0f172a]">
          {t("This page does not exist")}
        </h1>
        <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-[#5b6b82]">
          {t(
            "The address may be mistyped, or the page may have moved. Your account and your data are unaffected.",
          )}
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[38px] items-center justify-center rounded-xl bg-[#1d4ed8] px-4 py-2.5 text-[12px] font-semibold text-white shadow-[0_6px_16px_-10px_rgba(29,78,216,0.85)] transition hover:-translate-y-px hover:bg-[#1a44c2]"
        >
          {t("Back to my dashboard")}
        </Link>
      </div>
    </main>
  );
}
