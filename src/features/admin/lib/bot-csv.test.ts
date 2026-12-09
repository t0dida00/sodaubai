import { describe, expect, it } from "vitest";
import { CSV_BOM, parseCsv } from "@/lib/csv";
import { BOT_IMPORT_COLUMNS, BOT_SAMPLE_CSV, parseBotCsv } from "./bot-csv";

describe("parseBotCsv", () => {
  it("reads the table's column names, in any order and case, and ignores the others", () => {
    const text = `${CSV_BOM}Status,Secret,BOT NAME,Account\r\nactive,fb/bot-1,Bot 1,bot.one\r\n\r\npaused,fb/bot-2,"Bot 2, Hà Nội",\r\n`;
    expect(parseBotCsv(text)).toEqual({
      rows: [
        { line: 2, label: "Bot 1", account: "bot.one", secretRef: "fb/bot-1" },
        { line: 4, label: "Bot 2, Hà Nội", account: "", secretRef: "fb/bot-2" },
      ],
      errors: [],
    });
  });

  it("also reads the API's names", () => {
    expect(parseBotCsv("label,account,secret_ref\nBot 1,x,fb/1\n").rows).toEqual([{ line: 2, label: "Bot 1", account: "x", secretRef: "fb/1" }]);
  });

  it("refuses a file without the required columns", () => {
    expect(parseBotCsv("").errors[0].message).toBe("The file is empty");
    expect(parseBotCsv("Bot name,Account\nBot 1,x\n").errors[0]).toEqual({
      line: 1,
      message: "The first line must name the columns: Account, Bot name, Secret",
    });
  });

  it("reads back an export, whose columns are named like the table", () => {
    const exported = "Account,Bot name,Status,Status message,Secret,Last used,Last updated\r\nbot.one,Bot 1,paused,,fb/1,,2026-12-09T10:00:00+07:00\r\n";
    expect(parseBotCsv(exported).rows).toEqual([{ line: 2, label: "Bot 1", account: "bot.one", secretRef: "fb/1" }]);
  });

  it("offers a sample in the import's format, which it reads back", () => {
    expect(parseCsv(BOT_SAMPLE_CSV)[0].fields).toEqual([...BOT_IMPORT_COLUMNS]);
    const { rows, errors } = parseBotCsv(BOT_SAMPLE_CSV);
    expect(errors).toEqual([]);
    expect(rows.map((r) => r.label)).toEqual(["Bot Sài Gòn 1", "Bot Hà Nội 1"]);
    expect(rows.every((r) => /^[A-Za-z0-9][A-Za-z0-9_./-]*$/.test(r.secretRef))).toBe(true);
  });
});
