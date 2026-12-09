import { describe, expect, it } from "vitest";
import { parseCsv } from "@/lib/csv";
import { channel } from "@/test/admin-fixtures";
import { channelSampleCsv, channelsToCsv, parseChannelCsv } from "./channel-csv";

describe("channelsToCsv", () => {
  it("titles the columns as in the admin, and reads back as the same channels", () => {
    const csv = channelsToCsv([channel(), channel({ id: "b", name: "Trang B", url: "", bot: null, active: false, externalId: "123" })]);
    expect(parseCsv(csv).map((r) => r.fields)).toEqual([
      ["Channel", "Link", "Group ID", "Members", "Crawl interval", "Bot", "Status"],
      ["Review Sài Gòn", "https://facebook.com/groups/reviewsaigon", "", "12400", "60", "Bot Sài Gòn 1", "Tracked"],
      ["Trang B", "", "123", "12400", "60", "", "Paused"],
    ]);
    const { rows, errors } = parseChannelCsv(csv);
    expect(errors).toEqual([]);
    expect(rows[0]).toEqual({ line: 2, name: "Review Sài Gòn", url: "https://facebook.com/groups/reviewsaigon", externalId: "", members: 12400, crawlIntervalMinutes: 60, bot: "Bot Sài Gòn 1" });
  });
});

describe("parseChannelCsv", () => {
  it("reads the API's column names too, in any order and case, ignores unknown ones, and defaults empty numbers to 0", () => {
    const { rows, errors } = parseChannelCsv("URL,Name,note,crawl_interval_minutes\nhttps://www.facebook.com/groups/a,Nhóm A,xyz,\n");
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ line: 2, name: "Nhóm A", url: "https://www.facebook.com/groups/a", externalId: "", members: 0, crawlIntervalMinutes: 0, bot: "" }]);
  });

  it("accepts thousands separators in Members and refuses numbers that are not whole", () => {
    const { rows, errors } = parseChannelCsv('Channel,Members,Crawl interval\nA,"12,400",30\nB,many,30\nC,1,1.5x\n');
    expect(rows.map((r) => [r.name, r.members])).toEqual([["A", 12400]]);
    expect(errors).toEqual([
      { line: 3, message: "Members must be a whole number" },
      { line: 4, message: "Crawl interval must be a whole number of minutes" },
    ]);
  });

  it("needs a header naming the columns", () => {
    expect(parseChannelCsv("").errors[0].message).toBe("The file is empty");
    expect(parseChannelCsv("Nhóm A,https://x\n").errors[0].message).toMatch(/^The first line must name the columns: Channel, Link/);
  });
});

describe("channelSampleCsv", () => {
  it("fills its Bot column with the bot account given", () => {
    expect(parseChannelCsv(channelSampleCsv("FB Bot")).rows[0].bot).toBe("FB Bot");
  });

  it("is a file the import reads without errors", () => {
    const { rows, errors } = parseChannelCsv(channelSampleCsv());
    expect(errors).toEqual([]);
    expect(rows).toEqual([{ line: 2, name: "Hóng biến đường phố", url: "https://www.facebook.com/groups/example", externalId: "", members: 0, crawlIntervalMinutes: 120, bot: "" }]);
  });
});
