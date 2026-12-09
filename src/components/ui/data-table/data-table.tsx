import { Fragment, type ReactNode } from "react";

export interface Column<T> {
  key: string;
  /** Header text; give an sr-only label for columns without a visible header (e.g. actions). */
  header: ReactNode;
  /** `index` is the row's 0-based position, e.g. for a "#" column. */
  cell: (row: T, index: number) => ReactNode;
  /** Applied to the header and every cell of the column: width, alignment, nowrap. */
  className?: string;
}

/**
 * Table for every list of records in the admin. Flat, like the rest of the site: a header row and 1px rules between
 * rows, no box around it. On narrow screens the table keeps `minWidth` and scrolls sideways inside its own container,
 * so the page itself never scrolls horizontally.
 *
 * `expanded` puts a full-width row under a record (e.g. its edit form); `empty` replaces the table when there are no rows.
 * No hooks: usable from Server and Client Components alike.
 */
export function DataTable<T>({
  label,
  columns,
  rows,
  rowKey,
  expanded,
  empty,
  minWidth = 720,
  className = "",
}: {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  expanded?: (row: T) => ReactNode;
  empty?: ReactNode;
  minWidth?: number;
  className?: string;
}) {
  if (rows.length === 0 && empty !== undefined) return <>{empty}</>;
  return (
    // relative: screen-reader-only text (position: absolute) must stay inside the scroll box, or it widens the page
    <div className={`relative overflow-x-auto ${className}`}>
      <table aria-label={label} className="w-full border-collapse text-left text-sm" style={{ minWidth }}>
        <thead>
          <tr className="border-b border-line">
            {columns.map((c) => (
              <th
                key={c.key}
                scope="col"
                className={`whitespace-nowrap px-3 py-2.5 align-bottom first:pl-0 last:pr-0 text-[13px] font-semibold text-muted ${c.className ?? ""}`}
              >
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => {
            const extra = expanded?.(row);
            return (
              <Fragment key={rowKey(row)}>
                <tr className={`align-top ${extra ? "" : "border-b border-line"}`}>
                  {columns.map((c) => (
                    <td key={c.key} className={`px-3 py-3 first:pl-0 last:pr-0 ${c.className ?? ""}`}>
                      {c.cell(row, index)}
                    </td>
                  ))}
                </tr>
                {extra && (
                  <tr className="border-b border-line">
                    <td colSpan={columns.length} className="pb-5">
                      {extra}
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
