import { describe, expect, it } from "vitest";
import {
  parseAiSummary,
  splitSentences,
  summariseNoticeFallback,
  summaryToPoints,
  summaryToText,
} from "@/lib/notice-summary";

const notice = `Midterm examination room change.

The software engineering midterm will now be held in Building 5, Room 302 on 12 December at 09:00.
Please bring your student card and a black pen. Arrive fifteen minutes early.
The original room, Building 2 Room 101, is closed for maintenance.
If you have a clash with another exam, email the department office before 10 December.
Attendance at the midterm is compulsory.`;

describe("notice summary", () => {
  it("splits a notice into readable sentences", () => {
    const sentences = splitSentences(notice);
    expect(sentences.length).toBeGreaterThan(3);
    expect(sentences[0]).toContain("Midterm");
  });

  it("keeps the date, room, action and deadline points", () => {
    const points = summariseNoticeFallback(
      "Midterm room change",
      notice,
    );
    expect(points).toHaveLength(4);
    const joined = points.join(" ").toLowerCase();
    expect(joined).toContain("12 december");
    expect(joined).toContain("building 5");
    expect(joined).toMatch(/bring|arrive|email/);
    expect(joined).toContain("10 december");
  });

  it("does not invent text when the notice is empty", () => {
    expect(summariseNoticeFallback("Empty", "")).toEqual([]);
  });

  it("round-trips the stored bullet text", () => {
    const points = ["First point.", "Second point with a date 12 December."];
    const stored = summaryToText(points);
    expect(stored).toBe("• First point.\n• Second point with a date 12 December.");
    expect(summaryToPoints(stored)).toEqual(points);
  });

  it("accepts bullet output from the model and rejects an introduction", () => {
    const raw = `Here are the key points:
- The room changed to Building 5 Room 302.
- Bring your student card and arrive early.
- The deadline to report a clash is 10 December.`;
    const points = parseAiSummary(raw);
    expect(points).toHaveLength(3);
    expect(points[0]).toContain("Building 5");
    expect(points.join(" ")).not.toContain("Here are");
  });
});
