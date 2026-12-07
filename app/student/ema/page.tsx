import { requireRole } from "@/lib/auth";
import { StudentShell } from "@/components/StudentShell";
import { EmaChat } from "./EmaChat";
import { EmaMark } from "@/components/EmaMark";
import { getLocale } from "@/lib/locale";
import { translate } from "@/lib/i18n";

export default async function EmaPage() {
  const { profile } = await requireRole("student");
  const locale = await getLocale();
  const t = (source: string) => translate(locale, source);

  return (
    <StudentShell
      profile={profile}
      current="/student/ema"
      title={t("EMA support")}
      subtitle={t(
        "Ask in plain language. Answers are read from your own record and the official university calendar.",
      )}
    >
      <div className="mb-4 flex items-center gap-4 rounded-2xl border border-[#e5e7eb] bg-white p-5">
        <EmaMark size={52} />
        <div>
          <p className="text-[16px] font-semibold text-[#0f172a]">
            EMA · {t("your study assistant")}
          </p>
          <p className="mt-1 max-w-xl text-[12.5px] leading-relaxed text-[#475569]">
            {t(
              "Attendance, routine, deadlines, leave and your course plan — answered from your own record. If EMA cannot verify something, it says so.",
            )}
          </p>
        </div>
      </div>

      <EmaChat name={profile.full_name ?? "student"} />
    </StudentShell>
  );
}
