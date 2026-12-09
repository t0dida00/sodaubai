import { describe, expect, it } from "vitest";
import { CSV_BOM, parseCsv, toCsv } from "./csv";

describe("parseCsv", () => {
  it("reads quoted fields, doubled quotes, commas and line breaks inside quotes, CRLF and a BOM", () => {
    const text = `${CSV_BOM}name,url\r\n"Hội ""Review"", Sài Gòn",https://a\r\n\r\n"Hai\ndòng",b\n`;
    expect(parseCsv(text)).toEqual([
      { line: 1, fields: ["name", "url"] },
      { line: 2, fields: ['Hội "Review", Sài Gòn', "https://a"] },
      { line: 4, fields: ["Hai\ndòng", "b"] },
    ]);
  });

  it("keeps empty fields and a last line without a line break", () => {
    expect(parseCsv("a,,c\nx,y,")).toEqual([
      { line: 1, fields: ["a", "", "c"] },
      { line: 2, fields: ["x", "y", ""] },
    ]);
  });
});

describe("toCsv", () => {
  it("writes a BOM, CRLF, quotes when needed, and guards formulas", () => {
    expect(toCsv([["name", "members"], ['Shop "A", Q7', 1200], ["=HYPERLINK(1)", null], ["-1", true]])).toBe(
      `${CSV_BOM}name,members\r\n"Shop ""A"", Q7",1200\r\n'=HYPERLINK(1),\r\n'-1,true\r\n`,
    );
  });

  it("round-trips through parseCsv", () => {
    const rows = [["a", "b,c"], ['d"e', "f\ng"]];
    expect(parseCsv(toCsv(rows)).map((r) => r.fields)).toEqual(rows);
  });
});
