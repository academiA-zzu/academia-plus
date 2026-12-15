import { describe, expect, it } from "vitest";
import { maskIdentityNumber } from "../lib/student-records";

/**
 * The Today page can be shared on a screen or photographed, so a passport,
 * visa or permit number appears masked there. Profile keeps the full number.
 */
describe("maskIdentityNumber", () => {
  it("keeps the last four characters and hides the rest", () => {
    expect(maskIdentityNumber("NO8049275")).toBe("•••••9275");
    expect(maskIdentityNumber("X1-L2863057")).toBe("••••••3057");
  });

  it("never returns more than four visible characters", () => {
    for (const value of ["NO8049275", "X1-L2863057", "A1B2", "12"]) {
      const visible = maskIdentityNumber(value).replace(/•/g, "");
      expect(visible.length).toBeLessThanOrEqual(4);
    }
  });

  it("fully masks a number that is four characters or shorter", () => {
    expect(maskIdentityNumber("A1B2")).toBe("••••");
    expect(maskIdentityNumber("12")).toBe("••");
  });

  it("tolerates surrounding spaces from a pasted record", () => {
    expect(maskIdentityNumber("  NO8049275  ")).toBe("•••••9275");
  });
});
