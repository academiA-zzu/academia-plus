import { describe, expect, it } from "vitest";
import {
  ATTENDANCE_THRESHOLD,
  CHECKIN_WINDOW_SECONDS,
  absencesAllowed,
  checkinClosesAt,
  countsAsAttended,
  isBelowThreshold,
  isCheckinWindowOpen,
  isCodeCurrent,
  millisLeft,
  percentage,
  round2,
  sessionsToRecover,
} from "../lib/attendance-core";
describe("percentage", () => {
  it("returns null when no session has been held, not 0 %", () => {
    expect(percentage(0, 0)).toBeNull();
    expect(percentage(5, 0)).toBeNull();
  });

  it("handles 0 % attendance", () => {
    expect(percentage(0, 4)).toBe(0);
    expect(isBelowThreshold(0, 4)).toBe(true);
  });

  it("handles 100 % attendance", () => {
    expect(percentage(4, 4)).toBe(100);
    expect(isBelowThreshold(4, 4)).toBe(false);
  });

  it("counts a late arrival as attended", () => {
    expect(countsAsAttended("late")).toBe(true);
    expect(countsAsAttended("present")).toBe(true);
    expect(percentage(3, 4)).toBe(75);
  });

  it("does not count an excused absence as attended", () => {
    expect(countsAsAttended("excused")).toBe(false);
    expect(percentage(3, 4)).toBe(75);
  });

  it("returns 66.67 for two of three, matching the schema view", () => {
    expect(percentage(2, 3)).toBe(66.67);
  });

  it("clamps impossible input instead of drawing above 100 %", () => {
    expect(percentage(9, 4)).toBe(100);
    expect(percentage(-1, 4)).toBe(0);
  });
});

describe("the 75 % boundary", () => {
  it("treats exactly 75 % as not below the threshold", () => {
    expect(ATTENDANCE_THRESHOLD).toBe(75);
    expect(isBelowThreshold(3, 4)).toBe(false);
    expect(isBelowThreshold(74, 100)).toBe(true);
    expect(isBelowThreshold(75, 100)).toBe(false);
  });

  it("never calls an empty class at risk", () => {
    expect(isBelowThreshold(0, 0)).toBe(false);
  });
});

describe("absencesAllowed", () => {
  it("gives no free absence to a student already below 75 %", () => {
    expect(absencesAllowed(2, 4)).toBe(0); // 50 %
    expect(absencesAllowed(0, 3)).toBe(0); // 0 %
  });

  it("gives no free absence to a student sitting exactly on 75 %", () => {
    // One miss from 3 of 4 would be 3 of 5 = 60 %.
    expect(absencesAllowed(3, 4)).toBe(0);
  });

  it("counts the misses a 100 % student can afford", () => {
    // 4 of 4: one miss gives 4 of 5 = 80 %, two give 4 of 6 = 66 %.
    expect(absencesAllowed(4, 4)).toBe(1);
    expect(absencesAllowed(4, 5)).toBe(0); // 80 %: one more miss is 66 %
  });

  it("allows exactly two misses from 90 %: 9 of 12 is the boundary", () => {
    expect(absencesAllowed(9, 10)).toBe(2);
    expect(absencesAllowed(9, 12)).toBe(0); // already at the line
  });

  it("returns 0 before any session has been held", () => {
    expect(absencesAllowed(0, 0)).toBe(0);
  });
});

describe("sessionsToRecover", () => {  it("returns 0 when the student is already on or above 75 %", () => {
    expect(sessionsToRecover(3, 4)).toBe(0);
    expect(sessionsToRecover(10, 10)).toBe(0);
  });

  it("matches a hand calculation for 2 of 4", () => {
    // (2 + n) / (4 + n) >= 0.75  ->  n >= 4
    expect(sessionsToRecover(2, 4)).toBe(4);
  });

  it("matches a hand calculation for 0 of 4", () => {
    // (0 + n) / (4 + n) >= 0.75  ->  n >= 12
    expect(sessionsToRecover(0, 4)).toBe(12);
  });

  it("returns 0 when no session has been held", () => {
    expect(sessionsToRecover(0, 0)).toBe(0);
  });
});

describe("check-in window", () => {
  const start = new Date("2026-12-07T02:00:00.000Z");

  it("closes exactly two minutes after the session starts", () => {
    expect(CHECKIN_WINDOW_SECONDS).toBe(120);
    expect(checkinClosesAt(start)).toBe("2026-12-07T02:02:00.000Z");
    expect(
      isCheckinWindowOpen({ starts_at: start.toISOString() }, start),
    ).toBe(true);
    expect(
      isCheckinWindowOpen(
        { starts_at: start.toISOString() },
        new Date(start.getTime() + 119_000),
      ),
    ).toBe(true);
    expect(
      isCheckinWindowOpen(
        { starts_at: start.toISOString() },
        new Date(start.getTime() + 120_000),
      ),
    ).toBe(false);
  });

  it("prefers the explicit deadline column", () => {
    expect(
      isCheckinWindowOpen(
        {
          starts_at: start.toISOString(),
          checkin_closes_at: "2026-12-07T02:01:00.000Z",
        },
        new Date(start.getTime() + 90_000),
      ),
    ).toBe(false);
  });

  it("falls back to created_at on a legacy row", () => {
    expect(
      isCheckinWindowOpen(
        { created_at: start.toISOString() },
        new Date(start.getTime() + 60_000),
      ),
    ).toBe(true);
  });

  it("accepts a session with no timing columns rather than failing open", () => {
    expect(isCheckinWindowOpen({})).toBe(true);
  });
});

describe("code expiry", () => {
  const now = new Date("2026-12-07T02:00:00.000Z");
  it("accepts a code inside its 30 seconds", () => {
    expect(isCodeCurrent("2026-12-07T02:00:29.000Z", now)).toBe(true);
  });
  it("rejects an old code", () => {
    expect(isCodeCurrent("2026-12-07T01:59:55.000Z", now)).toBe(false);
    expect(isCodeCurrent(null, now)).toBe(false);
  });
});

describe("small numeric helpers", () => {
  it("rounds to two decimals", () => {
    expect(round2(66.666666)).toBe(66.67);
    expect(round2(75)).toBe(75);
  });

  it("never returns a negative time left", () => {
    expect(millisLeft("2026-12-07T01:00:00.000Z", new Date("2026-12-07T02:00:00.000Z"))).toBe(0);
    expect(millisLeft("2026-12-07T03:00:00.000Z", new Date("2026-12-07T02:00:00.000Z"))).toBe(3_600_000);
  });
});
