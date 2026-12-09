import { describe, expect, it } from "vitest";
import { exportFileName, formatCount, formatDate, formatDateTime, formatDayMonth, formatDecimal, formatTime } from "./format";

const ISO = "2026-12-06T21:40:00+07:00";

describe("format", () => {
  it("formatDate trả về dd/mm/yyyy theo giờ Việt Nam", () => {
    expect(formatDate(ISO)).toBe("06/12/2026");
    // 23:30 UTC on the 5th = 06:30 AM on the 6th in Vietnam
    expect(formatDate("2026-12-05T23:30:00Z")).toBe("06/12/2026");
  });

  it("formatTime trả về HH:mm 24 giờ", () => {
    expect(formatTime(ISO)).toBe("21:40");
    expect(formatTime("2026-12-06T08:05:00+07:00")).toBe("08:05");
  });

  it("formatDateTime trả về HH:mm · dd/mm/yyyy (dấu /, không phải -)", () => {
    expect(formatDateTime("2026-12-06T22:00:00+07:00")).toBe("22:00 · 06/12/2026");
  });

  it("formatCount rút gọn số từ 1000 trở lên", () => {
    expect(formatCount(386)).toBe("386");
    expect(formatCount(2400)).toBe("2,4K");
    expect(formatCount(1000)).toBe("1K");
    expect(formatCount(12345)).toBe("12,3K");
    expect(formatCount(1_240_000)).toBe("1,2 Tr");
    expect(formatCount(2_000_000)).toBe("2 Tr");
  });

  it("formatDecimal dùng dấu phẩy, 2 chữ số thập phân", () => {
    expect(formatDecimal(0.94)).toBe("0,94");
    expect(formatDecimal(0.7)).toBe("0,70");
  });
});

describe("formatDayMonth", () => {
  it("writes a Vietnam day as dd/mm", () => {
    expect(formatDayMonth("2026-12-07")).toBe("07/12");
    expect(formatDayMonth("2026-01-31")).toBe("31/01");
  });
});

describe("exportFileName", () => {
  it("names an export after its section and the time in Vietnam", () => {
    expect(exportFileName("Channels", new Date("2026-12-09T10:45:00Z"))).toBe("Channels_Export_09-12-2026-17-45.csv");
    expect(exportFileName("NewsSites", new Date("2026-12-31T20:05:00Z"))).toBe("NewsSites_Export_01-01-2027-03-05.csv");
  });
});
