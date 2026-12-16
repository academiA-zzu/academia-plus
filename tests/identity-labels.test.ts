import { describe, expect, it } from "vitest";
import { locales, translate } from "@/lib/i18n";
import { documentNumberLabel, kindLabel } from "@/lib/student-records";

/**
 * Akib's interface review found the residence permit card labelled "Visa
 * number": the field only asked whether the record was a passport. No student
 * record in the database carries a permit, so the live site cannot show the
 * wrong label — the mapping itself is what has to be right.
 */
describe("identity document labels", () => {
  it("names the number after the document that carries it", () => {
    expect(documentNumberLabel("passport")).toBe("Passport number");
    expect(documentNumberLabel("visa")).toBe("Visa number");
    expect(documentNumberLabel("residence_permit")).toBe("Permit number");
    expect(documentNumberLabel("other")).toBe("Document number");
  });

  it("names each card after its document", () => {
    expect(kindLabel("passport")).toBe("Passport");
    expect(kindLabel("visa")).toBe("Visa");
    expect(kindLabel("residence_permit")).toBe("Residence permit");
    expect(kindLabel("other")).toBe("Document");
  });

  it("translates every label it can return", () => {
    const labels = [
      kindLabel("passport"),
      kindLabel("visa"),
      kindLabel("residence_permit"),
      kindLabel("other"),
      documentNumberLabel("passport"),
      documentNumberLabel("visa"),
      documentNumberLabel("residence_permit"),
      documentNumberLabel("other"),
    ];
    for (const label of labels) {
      // Chinese and Arabic never coincide with the English label, so a missing
      // entry falls back to English and shows up here. French and Bangla are
      // covered by the coverage test in i18n.test.ts.
      for (const locale of locales) {
        if (locale !== "zh" && locale !== "ar") continue;
        expect(translate(locale, label)).not.toBe(label);
      }
    }
  });
});
