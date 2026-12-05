type Supabase = {
  from: (table: string) => any;
};

/**
 * Creates in-app reminders automatically for things with a real deadline:
 * newly published notices and quizzes that close soon. The check is
 * idempotent, so opening the dashboard twice does not duplicate reminders.
 */
export async function syncStudentReminders(supabase: Supabase, userId: string) {
  const { data: memberships } = await supabase
    .from("class_members")
    .select("class_id")
    .eq("student_id", userId);
  const classIds = (memberships ?? []).map(
    (m: { class_id: string }) => m.class_id,
  );
  if (classIds.length === 0) return;

  const { data: existing } = await supabase
    .from("notifications")
    .select("title")
    .eq("user_id", userId);
  const titles = new Set(
    (existing ?? []).map((n: { title: string }) => n.title),
  );

  const soon = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [{ data: quizzes }, { data: notices }, { data: attempts }] =
    await Promise.all([
      supabase
        .from("quizzes")
        .select("id, title, closes_at")
        .in("class_id", classIds)
        .eq("status", "published")
        .not("closes_at", "is", null)
        .lte("closes_at", soon)
        .gte("closes_at", new Date().toISOString()),
      supabase
        .from("notices")
        .select("id, title, published_at")
        .in("class_id", classIds)
        .gte("published_at", yesterday),
      supabase.from("quiz_attempts").select("quiz_id").eq("student_id", userId),
    ]);

  const attempted = new Set(
    (attempts ?? []).map((a: { quiz_id: string }) => a.quiz_id),
  );
  const inserts = [];

  for (const quiz of quizzes ?? []) {
    if (attempted.has(quiz.id)) continue;
    const title = `Quiz closing soon: ${quiz.title}`;
    if (titles.has(title)) continue;
    inserts.push({
      user_id: userId,
      kind: "quiz",
      title,
      body: `Closes ${new Date(quiz.closes_at).toLocaleString("en-GB", { timeZone: "Asia/Shanghai" })} (China time).`,
      link: "/student/quiz",
    });
  }

  for (const notice of notices ?? []) {
    const title = `New notice: ${notice.title}`;
    if (titles.has(title)) continue;
    inserts.push({
      user_id: userId,
      kind: "notice",
      title,
      body: "Published within the last 24 hours.",
      link: "/student/notices",
    });
  }

  if (inserts.length > 0) {
    await supabase.from("notifications").insert(inserts);
  }
}
