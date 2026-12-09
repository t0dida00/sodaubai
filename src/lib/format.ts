const TZ = "Asia/Ho_Chi_Minh";

export function formatTime(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  }).format(new Date(iso));
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: TZ,
  }).format(new Date(iso));
}

/** "21:40 · 06/12/2026" — shared date-time format on the detail page. */
export function formatDateTime(iso: string) {
  return `${formatTime(iso)} · ${formatDate(iso)}`;
}

/** "08/12 07:49:58" — log timestamps (Monitor), to the second. */
export function formatLogTime(iso: string) {
  const parts = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
    timeZone: TZ,
  }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${part("day")}/${part("month")} ${part("hour")}:${part("minute")}:${part("second")}`;
}

/** 2400 → "2,4K", 386 → "386" */
/**
 * Name of an exported file: "<Section>_Export_dd-mm-yyyy-HH-mm.<extension>" in Vietnam time, e.g.
 * exportFileName("Channels", new Date()) → "Channels_Export_09-12-2026-17-45.csv".
 */
export function exportFileName(section: string, at: Date, extension = "csv") {
  const parts = new Intl.DateTimeFormat("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: TZ,
  }).formatToParts(at);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "";
  return `${section}_Export_${part("day")}-${part("month")}-${part("year")}-${part("hour")}-${part("minute")}.${extension}`;
}

export function formatCount(n: number) {
  if (n < 1000) return String(n);
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} Tr`;
  const k = n / 1000;
  return `${k.toLocaleString("vi-VN", { maximumFractionDigits: 1 })}K`;
}

export function formatDecimal(n: number) {
  return n.toLocaleString("vi-VN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

/** Crawl interval: 30 → "30 phút", 120 → "2 giờ", 90 → "90 phút". */
export function formatInterval(minutes: number) {
  return minutes >= 60 && minutes % 60 === 0 ? `${minutes / 60} giờ` : `${minutes} phút`;
}

/** "2026-12-07" (a day in Vietnam time) → "07/12", for chart axes. */
export function formatDayMonth(date: string) {
  // vi-VN writes day + month alone as "07-12"; take it from the full date instead to keep the slash
  return formatDate(`${date}T12:00:00+07:00`).slice(0, 5);
}
