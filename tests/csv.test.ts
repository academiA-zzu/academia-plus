import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "../lib/csv";

describe("parseCsv", () => {
  it("parses a simple header and data row", () => {
    expect(parseCsv("full_name,email\nA Student,a@zzu.edu.cn")).toEqual([
      ["full_name", "email"],
      ["A Student", "a@zzu.edu.cn"],
    ]);
  });

  it("handles quoted commas, doubled quotes and line breaks inside a cell", () => {
    const text =
      'full_name,note\n"Doe, Jane","She said ""hello""\nsecond line"';
    expect(parseCsv(text)).toEqual([
      ["full_name", "note"],
      ["Doe, Jane", 'She said "hello"\nsecond line'],
    ]);
  });

  it("accepts CRLF line endings and a leading byte-order mark", () => {
    expect(parseCsv("\uFEFFa,b\r\n1,2\r\n\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });

  it("keeps rows that are only whitespace out of the batch", () => {
    expect(parseCsv("a,b\n , \n1,2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ]);
  });
});

describe("toCsv", () => {
  it("always quotes header and data cells and ends with CRLF", () => {
    expect(toCsv(["name", "note"], [["Kenza", 'line "one"']])).toBe(
      '"name","note"\r\n"Kenza","line ""one"""\r\n',
    );
  });

  it("neutralises spreadsheet formula starts", () => {
    const csv = toCsv(
      ["name", "value"],
      [
        ["=HYPERLINK(\"http://evil\")", "normal"],
        ["+1+1", "@SUM(A1)"],
        ["-2", "  =cmd"],
      ],
    );
    const lines = csv.split("\r\n").filter(Boolean);
    expect(lines[1]).toBe('"\'=HYPERLINK(""http://evil"")","normal"');
    expect(lines[2]).toBe('"\'+1+1","\'@SUM(A1)"');
    expect(lines[3]).toBe('"\'-2","\'  =cmd"');
  });

  it("writes null and undefined as empty cells", () => {
    expect(toCsv(["a", "b"], [[null, undefined]])).toBe(
      '"a","b"\r\n"",""\r\n',
    );
  });
});
