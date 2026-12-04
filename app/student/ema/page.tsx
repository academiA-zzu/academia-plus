import { requireRole } from "@/lib/auth";
import { Card, StudentShell } from "@/components/StudentShell";
import { EmaChat } from "./EmaChat";

export default async function EmaPage() {
  const { profile } = await requireRole("student");
  return (
    <StudentShell
      profile={profile}
      current="/student/ema"
      title="EMA support"
      subtitle="Ask in plain language. Answers are read from your own record."
    >
      <Card title="Ask EMA">
        <EmaChat />
      </Card>
    </StudentShell>
  );
}
