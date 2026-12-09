/**
 * CSV for the admin's exports and imports (RFC 4180: comma-separated, fields with a comma, quote or line break in
 * double quotes, a quote doubled inside them).
 */

/** Byte order mark: tells Excel the file is UTF-8, so Vietnamese text opens correctly. */
export const CSV_BOM = "﻿";

/**
 * Reads CSV text into rows of fields. A leading byte order mark is dropped; lines end with LF or CRLF; blank lines
 * are skipped. Each row keeps the 1-based line it starts on (a quoted field may span lines), for error messages.
 */
export function parseCsv(text: string): { line: number; fields: string[] }[] {
  const rows: { line: number; fields: string[] }[] = [];
  let fields: string[] = [];
  let field = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  let i = text.startsWith(CSV_BOM) ? 1 : 0;
  const endRow = () => {
    fields.push(field);
    if (fields.length > 1 || fields[0].trim() !== "") rows.push({ line: rowLine, fields });
    fields = [];
    field = "";
  };
  for (; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        if (c === "\n") line++;
        field += c;
      }
      continue;
    }
    if (c === '"' && field === "") quoted = true;
    else if (c === ",") {
      fields.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      endRow();
      line++;
      rowLine = line;
    } else field += c;
  }
  if (field !== "" || fields.length > 0) endRow();
  return rows;
}

/** A cell a spreadsheet would run as a formula ("=", "+", "-", "@", or a tab or carriage return first). */
const FORMULA = /^[=+\-@\t\r]/;

/**
 * Writes rows as CSV text with CRLF line ends and a byte order mark. Text that a spreadsheet would read as a formula
 * gets a leading apostrophe (formula injection); numbers are written as they are. null and undefined are empty.
 */
export function toCsv(rows: (string | number | boolean | null | undefined)[][]): string {
  const cell = (v: string | number | boolean | null | undefined) => {
    if (v === null || v === undefined) return "";
    if (typeof v === "number" || typeof v === "boolean") return String(v);
    const s = FORMULA.test(v) ? `'${v}` : v;
    return /[",\r\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s;
  };
  return CSV_BOM + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
