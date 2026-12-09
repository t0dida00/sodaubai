import { parseCsv, toCsv } from "@/lib/csv";
import type { Channel, ChannelImportRow, ImportRowError } from "@/types/admin";

/**
 * Columns an import reads, titled as in the admin (the channels table and its form). The first line of the file
 * names them, in any order and case; the API's names (name, url, external_id, members, crawl_interval_minutes, bot)
 * are read too; other columns are ignored.
 */
export const CHANNEL_IMPORT_COLUMNS = ["Channel", "Link", "Group ID", "Members", "Crawl interval", "Bot"] as const;

type Field = "name" | "url" | "externalId" | "members" | "interval" | "bot";

const ALIASES: Record<string, Field> = {
  channel: "name",
  "channel name": "name",
  name: "name",
  link: "url",
  url: "url",
  "group id": "externalId",
  external_id: "externalId",
  members: "members",
  "crawl interval": "interval",
  "crawl interval (minutes)": "interval",
  crawl_interval_minutes: "interval",
  bot: "bot",
};

/** Columns of the export: the import's, then "Status" as in the table (read only: an import adds tracked channels). */
const EXPORT_COLUMNS = [...CHANNEL_IMPORT_COLUMNS, "Status"];

/** The channels as CSV, in the import's format, so an export can be edited and imported elsewhere. */
export function channelsToCsv(channels: Channel[]): string {
  return toCsv([
    EXPORT_COLUMNS,
    ...channels.map((c) => [c.name, c.url, c.externalId ?? "", c.members, c.crawlIntervalMinutes, c.bot?.label ?? "", c.active ? "Tracked" : "Paused"]),
  ]);
}

/**
 * The sample file: the import's columns and one example line, its Bot column filled with `bot` (the name of an
 * existing bot account, so the sample imports as it is; "" when there is none).
 */
export function channelSampleCsv(bot = ""): string {
  return toCsv([[...CHANNEL_IMPORT_COLUMNS], ["Hóng biến đường phố", "https://www.facebook.com/groups/example", "", 0, 120, bot]]);
}

/** A whole number, or 0 for an empty field; null when it is not one. */
function wholeNumber(raw: string): number | null {
  const s = raw.trim().replaceAll(/[\s.,]/g, "");
  if (s === "") return 0;
  return /^\d+$/.test(s) ? Number(s) : null;
}

/**
 * Reads a channels CSV: the first line names the columns (see CHANNEL_IMPORT_COLUMNS; "Channel" is required). Each
 * other line becomes a row with its line number; lines whose numbers are not whole numbers are refused here, the
 * rest is checked by the backend.
 */
export function parseChannelCsv(text: string): { rows: ChannelImportRow[]; errors: ImportRowError[] } {
  const [header, ...lines] = parseCsv(text);
  if (!header) return { rows: [], errors: [{ line: 1, message: "The file is empty" }] };
  const index = new Map<Field, number>();
  header.fields.forEach((title, i) => {
    const field = ALIASES[title.trim().toLowerCase()];
    if (field && !index.has(field)) index.set(field, i);
  });
  if (!index.has("name")) return { rows: [], errors: [{ line: header.line, message: `The first line must name the columns: ${CHANNEL_IMPORT_COLUMNS.join(", ")}` }] };
  const value = (fields: string[], field: Field) => {
    const i = index.get(field);
    return i === undefined ? "" : (fields[i] ?? "").trim();
  };
  const rows: ChannelImportRow[] = [];
  const errors: ImportRowError[] = [];
  for (const { line, fields } of lines) {
    const members = wholeNumber(value(fields, "members"));
    const interval = wholeNumber(value(fields, "interval"));
    if (members === null) {
      errors.push({ line, message: "Members must be a whole number" });
      continue;
    }
    if (interval === null) {
      errors.push({ line, message: "Crawl interval must be a whole number of minutes" });
      continue;
    }
    rows.push({ line, name: value(fields, "name"), url: value(fields, "url"), externalId: value(fields, "externalId"), members, crawlIntervalMinutes: interval, bot: value(fields, "bot") });
  }
  return { rows, errors };
}
