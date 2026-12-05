import { requireRole } from "@/lib/auth";
import { StudentShell } from "@/components/StudentShell";
import { EmaChat } from "./EmaChat";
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
      <EmaChat name={profile.full_name ?? "student"} />
    </StudentShell>
  );
}
