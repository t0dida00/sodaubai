import { parseCsv, toCsv } from "@/lib/csv";
import type { BotImportRow, ImportRowError } from "@/types/admin";

/**
 * Columns an import reads, named like the admin's table (the first line of the file names them, in any case and any
 * order; others are ignored, so a file from "Export CSV", which adds the status and dates, can be imported as it is).
 * Bot name and Secret are required. Never a password or a cookie: Secret only names the secret on the crawler machine.
 */
export const BOT_IMPORT_COLUMNS = ["Account", "Bot name", "Secret"] as const;
export const BOT_REQUIRED_COLUMNS: readonly string[] = ["Bot name", "Secret"];

type Field = "account" | "label" | "secretRef";

/** Every heading a column may have: the table's, and the API's names. */
const HEADINGS: Record<string, Field> = {
  account: "account",
  "bot name": "label",
  label: "label",
  secret: "secretRef",
  "secret name": "secretRef",
  secret_ref: "secretRef",
  secretref: "secretRef",
};

/** The sample file offered by "Download sample file": the columns and two made-up accounts. */
export const BOT_SAMPLE_CSV = toCsv([
  [...BOT_IMPORT_COLUMNS],
  ["https://www.facebook.com/profile.php?id=1000000000001", "Bot Sài Gòn 1", "fb/bot-saigon-1"],
  ["", "Bot Hà Nội 1", "fb/bot-hanoi-1"],
]);

/**
 * Reads an accounts CSV: the first line names the columns (see BOT_IMPORT_COLUMNS). Each other line becomes a row
 * with its line number; the backend checks the rest (a name used once, no credential, a valid secret name).
 */
export function parseBotCsv(text: string): { rows: BotImportRow[]; errors: ImportRowError[] } {
  const [header, ...lines] = parseCsv(text);
  if (!header) return { rows: [], errors: [{ line: 1, message: "The file is empty" }] };
  const index = new Map<Field, number>();
  header.fields.forEach((name, i) => {
    const field = HEADINGS[name.trim().toLowerCase()];
    if (field && !index.has(field)) index.set(field, i);
  });
  if (!index.has("label") || !index.has("secretRef")) {
    return { rows: [], errors: [{ line: header.line, message: `The first line must name the columns: ${BOT_IMPORT_COLUMNS.join(", ")}` }] };
  }
  const value = (fields: string[], field: Field) => {
    const i = index.get(field);
    return i === undefined ? "" : (fields[i] ?? "").trim();
  };
  const rows = lines.map(({ line, fields }) => ({
    line,
    label: value(fields, "label"),
    account: value(fields, "account"),
    secretRef: value(fields, "secretRef"),
  }));
  return { rows, errors: [] };
}
