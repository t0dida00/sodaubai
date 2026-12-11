import { describe, expect, it } from "vitest";
import {
  dateTimeToIso,
  dateToIso,
  isoToDate,
  parseBotForm,
  parseChannelForm,
  parseNewsSourceForm,
  parseNewPostForm,
  parsePostForm,
  parseSettingsForm,
  topicTags,
  toLinkInputs,
} from "./form";

function formData(entries: [string, string][]) {
  const fd = new FormData();
  for (const [k, v] of entries) fd.append(k, v);
  return fd;
}

describe("topicTags", () => {
  it("a post's tags are its topics written as labels", () => {
    expect(topicTags(["my-pham", "lua-dao"])).toEqual(["Mỹ phẩm", "Lừa đảo"]);
    expect(topicTags([])).toEqual([]);
    // an unknown topic keeps its value so the backend can refuse it
    expect(topicTags(["khong-co"])).toEqual(["khong-co"]);
  });
});

describe("parsePostForm", () => {
  const base: [string, string][] = [
    ["summary", "  Title  "],
    ["location", "Quận 3"],
    ["categories", "my-pham"],
    ["categories", "lua-dao"],
    ["status", "verified"],
  ];

  it("reads every field, trimmed; tags follow the topics", () => {
    const update = parsePostForm(formData([...base, ["subjectName", "Spa K"], ["subjectKind", "Spa"]]));
    expect(update).toEqual({
      subject: { name: "Spa K", kind: "Spa" },
      location: "Quận 3",
      summary: "Title",
      tags: ["Mỹ phẩm", "Lừa đảo"],
      categories: ["my-pham", "lua-dao"],
      status: "verified",
    });
  });

  it("an empty subject means an incident (null)", () => {
    expect(parsePostForm(formData([...base, ["subjectName", " "], ["subjectKind", ""]])).subject).toBeNull();
  });

  it("keeps a half-filled subject so the backend can reject it", () => {
    expect(parsePostForm(formData([...base, ["subjectName", "Spa K"]])).subject).toEqual({ name: "Spa K", kind: "" });
  });
});

describe("news link dates", () => {
  it("converts between <input type=date> and ISO in Vietnam time", () => {
    expect(dateToIso("2026-12-05")).toBe("2026-12-05T00:00:00+07:00");
    expect(dateToIso("")).toBeNull();
    // 20:00 UTC on Dec 4 is already Dec 5 in Vietnam
    expect(isoToDate("2026-12-04T20:00:00Z")).toBe("2026-12-05");
  });

  it("drops empty rows and trims the others", () => {
    expect(
      toLinkInputs([
        { title: " Bài A ", publisher: "Báo B", url: " https://b.vn/a ", date: "2026-12-05" },
        { title: "", publisher: " ", url: "", date: "" },
        { title: "Bài C", publisher: "Báo D", url: "https://d.vn/c", date: "" },
      ]),
    ).toEqual([
      { title: "Bài A", publisher: "Báo B", url: "https://b.vn/a", publishedAt: "2026-12-05T00:00:00+07:00" },
      { title: "Bài C", publisher: "Báo D", url: "https://d.vn/c", publishedAt: null },
    ]);
  });
});

describe("operations forms", () => {
  it("reads a manual post, the time typed in Vietnam time", () => {
    expect(
      parseNewPostForm(
        formData([
          ["groupId", "review-sai-gon"],
          ["url", " https://facebook.com/groups/x/posts/9 "],
          ["postedAt", "2026-12-07T10:30"],
          ["content", " Nội dung "],
          ["summary", "Title"],
          ["location", ""],
          ["categories", "am-thuc"],
          ["categories", "lua-dao"],
        ]),
      ),
    ).toEqual({
      groupId: "review-sai-gon",
      url: "https://facebook.com/groups/x/posts/9",
      postedAt: "2026-12-07T10:30:00+07:00",
      content: "Nội dung",
      summary: "Title",
      location: "",
      categories: ["am-thuc", "lua-dao"],
      tags: ["Ẩm thực", "Lừa đảo"],
    });
    expect(dateTimeToIso("")).toBeNull();
  });

  it("reads a channel: members with separators, unchecked box → paused", () => {
    expect(
      parseChannelForm(
        formData([
          ["name", "Channel A"],
          ["url", "https://facebook.com/groups/a"],
          ["externalId", ""],
          ["members", "12.400"],
          ["crawlIntervalMinutes", "30"],
        ]),
      ),
    ).toEqual({
      name: "Channel A",
      url: "https://facebook.com/groups/a",
      externalId: "",
      members: 12400,
      crawlIntervalMinutes: 30,
      active: false,
      botId: null,
    });
  });

  it("reads the bot assigned to a channel; the empty option means none", () => {
    const read = (botId: string) =>
      parseChannelForm(formData([["name", "Channel A"], ["crawlIntervalMinutes", "30"], ["botId", botId]])).botId;
    expect(read("3")).toBe(3);
    expect(read("")).toBeNull();
  });

  it("reads a news source: unchecked box → paused", () => {
    expect(parseNewsSourceForm(formData([["name", " VnExpress "], ["domain", "https://vnexpress.net/"]]))).toEqual({
      name: "VnExpress",
      domain: "https://vnexpress.net/",
      active: false,
    });
    expect(parseNewsSourceForm(formData([["active", "on"]])).active).toBe(true);
  });

  it("sends an empty number as NaN (null in JSON), so the backend reports it", () => {
    const input = parseChannelForm(formData([["crawlIntervalMinutes", ""]]));
    expect(input.crawlIntervalMinutes).toBeNaN();
    expect(JSON.parse(JSON.stringify(input)).crawlIntervalMinutes).toBeNull();
  });

  it("reads a bot: any status other than active is paused", () => {
    expect(parseBotForm(formData([["label", " Bot "], ["account", " sodaubai.a "], ["secretRef", "crawler/a"], ["status", "checkpoint"]]))).toEqual({
      label: "Bot",
      account: "sodaubai.a",
      secretRef: "crawler/a",
      status: "paused",
    });
  });

  it("reads the settings, accepting a decimal comma", () => {
    expect(
      parseSettingsForm(
        formData([
          ["automationEnabled", "on"],
          ["hfModel", "org/model"],
          ["defaultCrawlIntervalMinutes", "60,0"],
          ["searchLogRetentionDays", "90"],
          ["telegramEnabled", "on"],
          ["telegramChatId", " -100123 "],
          ["siteUrl", "https://sodaubai.vn/"],
          ["checkPlatforms", "threads"],
        ]),
      ),
    ).toEqual({
      automationEnabled: true,
      crawlEnabled: false,
      hfModel: "org/model",
      defaultCrawlIntervalMinutes: 60,
      searchLogRetentionDays: 90,
      telegramEnabled: true,
      telegramChatId: "-100123",
      siteUrl: "https://sodaubai.vn",
      // An unticked box sends nothing, so only the platforms ticked come back.
      checkPlatforms: ["threads"],
    });
  });
});
