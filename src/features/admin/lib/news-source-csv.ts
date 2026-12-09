import { parseCsv, toCsv } from "@/lib/csv";
import type { ImportRowError, NewsSource, NewsSourceImportRow } from "@/types/admin";

/**
 * Columns an import reads, titled as in the admin (the news sites table and its form). The first line of the file
 * names them, in any order and case; the API's names (name, domain, active) are read too; other columns are ignored.
 */
export const NEWS_SOURCE_IMPORT_COLUMNS = ["Site", "Domain", "Status"] as const;

type Field = "name" | "domain" | "active";

const ALIASES: Record<string, Field> = { site: "name", name: "name", domain: "domain", status: "active", active: "active" };

/** The news sites as CSV, in the import's format (Status as in the table: In use / Paused). */
export function newsSourcesToCsv(sources: NewsSource[]): string {
  return toCsv([[...NEWS_SOURCE_IMPORT_COLUMNS], ...sources.map((s) => [s.name, s.domain, s.active ? "In use" : "Paused"])]);
}

/** The sample file: the import's columns and one example line. */
export function newsSourceSampleCsv(): string {
  return toCsv([[...NEWS_SOURCE_IMPORT_COLUMNS], ["VnExpress", "vnexpress.net", "In use"]]);
}

const IN_USE = new Set(["", "in use", "yes", "y", "true", "1"]);
const PAUSED = new Set(["paused", "no", "n", "false", "0"]);

/**
 * Reads a news sites CSV: the first line names the columns ("Site" and "Domain" are required; "Status" is In use or
 * Paused (or yes / no), In use when left empty). Each other line becomes a row with its line number; the rest is
 * checked by the backend.
 */
export function parseNewsSourceCsv(text: string): { rows: NewsSourceImportRow[]; errors: ImportRowError[] } {
  const [header, ...lines] = parseCsv(text);
  if (!header) return { rows: [], errors: [{ line: 1, message: "The file is empty" }] };
  const index = new Map<Field, number>();
  header.fields.forEach((title, i) => {
    const field = ALIASES[title.trim().toLowerCase()];
    if (field && !index.has(field)) index.set(field, i);
  });
  if (!index.has("name") || !index.has("domain")) {
    return { rows: [], errors: [{ line: header.line, message: `The first line must name the columns: ${NEWS_SOURCE_IMPORT_COLUMNS.join(", ")}` }] };
  }
  const value = (fields: string[], field: Field) => {
    const i = index.get(field);
    return i === undefined ? "" : (fields[i] ?? "").trim();
  };
  const rows: NewsSourceImportRow[] = [];
  const errors: ImportRowError[] = [];
  for (const { line, fields } of lines) {
    const status = value(fields, "active").toLowerCase();
    if (!IN_USE.has(status) && !PAUSED.has(status)) {
      errors.push({ line, message: "Status must be In use or Paused" });
      continue;
    }
    rows.push({ line, name: value(fields, "name"), domain: value(fields, "domain"), active: IN_USE.has(status) });
  }
  return { rows, errors };
}
