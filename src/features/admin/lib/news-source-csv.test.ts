import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { newsSource } from "@/test/admin-fixtures";
import { newsSourceSampleCsv, newsSourcesToCsv, parseNewsSourceCsv } from "./news-source-csv";

describe("news sites CSV", () => {
  it("titles the columns as in the admin, and reads the export back", () => {
    const csv = newsSourcesToCsv([newsSource(), newsSource({ id: 2, name: "Thanh Niên", domain: "thanhnien.vn", active: false })]);
    expect(parseCsv(csv).map((r) => r.fields)).toEqual([
      ["Site", "Domain", "Status"],
      [newsSource().name, newsSource().domain, "In use"],
      ["Thanh Niên", "thanhnien.vn", "Paused"],
    ]);
    const { rows, errors } = parseNewsSourceCsv(csv);
    expect(errors).toEqual([]);
    expect(rows.map((r) => [r.line, r.name, r.active])).toEqual([
      [2, newsSource().name, true],
      [3, "Thanh Niên", false],
    ]);
  });

  it("reads the API's names too, Status In use when empty, yes/no words, and refuses anything else", () => {
    const { rows, errors } = parseNewsSourceCsv("Domain,Name,Active\nvnexpress.net,VnExpress,\ntuoitre.vn,Tuổi Trẻ,FALSE\nx.vn,X,maybe\n");
    expect(rows).toEqual([
      { line: 2, name: "VnExpress", domain: "vnexpress.net", active: true },
      { line: 3, name: "Tuổi Trẻ", domain: "tuoitre.vn", active: false },
    ]);
    expect(errors).toEqual([{ line: 4, message: "Status must be In use or Paused" }]);
  });

  it("needs Site and Domain in the header, and its sample file reads without errors", () => {
    expect(parseNewsSourceCsv("Site\nVnExpress\n").errors[0].message).toBe("The first line must name the columns: Site, Domain, Status");
    expect(parseNewsSourceCsv(newsSourceSampleCsv())).toEqual({ rows: [{ line: 2, name: "VnExpress", domain: "vnexpress.net", active: true }], errors: [] });
  });
});
