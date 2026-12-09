import { Fragment, type CSSProperties, type ReactNode } from "react";

/**
 * Where a column goes when the table shows as cards (`cards`, phones): the leading control (a checkbox), the title,
 * a badge beside it, a line of short facts joined by "·" (an empty one, a cell holding only an element with
 * `data-blank`, is left out), a full-width text under them (a note, a reason), the row's actions, or nowhere. Columns without a place are
 * the card's details: hidden until its "More details" is opened, each under its header.
 */
export type CardPlace = "lead" | "title" | "badge" | "meta" | "body" | "actions" | "none";

export interface Column<T> {
  key: string;
  /** Header text; give an sr-only label for columns without a visible header (e.g. actions). */
  header: ReactNode;
  /** `index` is the row's 0-based position, e.g. for a "#" column. */
  cell: (row: T, index: number) => ReactNode;
  /** Applied to the header and every cell of the column: width, alignment, nowrap. */
  className?: string;
  /** Its place on a card (see CardPlace); the card's details when left out. */
  card?: CardPlace;
}

// On a card (below md) every cell is a flex item; `order` lays them out whatever the column order.
const CARD_CELL: Record<CardPlace | "details", string> = {
  lead: "max-md:order-10 max-md:pt-0.5",
  title: "max-md:order-20 max-md:min-w-0 max-md:flex-1",
  badge: "max-md:order-30 max-md:shrink-0",
  meta: "max-md:order-40 max-md:text-[13px] max-md:text-muted",
  body: "max-md:order-55 max-md:basis-full",
  // Left-aligned on a card, whatever the cell's own alignment on wider screens
  actions:
    "max-md:order-60 max-md:basis-full max-md:text-left max-md:[&_.items-end]:items-start max-md:[&_.justify-end]:justify-start max-md:[&_.text-right]:text-left",
  none: "max-md:hidden",
  // Hidden until the card's "More details" is open; the header is shown before the value
  details:
    "max-md:order-80 max-md:hidden max-md:basis-full max-md:group-has-[details[open]]/card:block max-md:text-[13px] " +
    "max-md:before:mr-1.5 max-md:before:text-muted max-md:before:content-[attr(data-label)]",
};

/** An empty cell that starts a new line on a card; nothing on wider screens. */
const CardBreak = ({ order }: { order: string }) => <td aria-hidden className={`hidden max-md:block max-md:h-0 max-md:basis-full ${order}`} />;

/**
 * Table for every list of records in the admin. Flat, like the rest of the site: a header row and 1px rules between
 * rows, no box around it. On narrow screens the table keeps `minWidth` and scrolls sideways inside its own container,
 * so the page itself never scrolls horizontally.
 *
 * With `cards`, below md each row shows as a card instead (see CardPlace): title and badge, a line of short facts,
 * the actions, and the remaining columns in a "More details" accordion (a native <details>; the cells it shows stay
 * table cells, opened through :has()). The same cells serve both layouts, so nothing is rendered twice.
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
  cards = false,
}: {
  label: string;
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string | number;
  expanded?: (row: T) => ReactNode;
  empty?: ReactNode;
  minWidth?: number;
  className?: string;
  cards?: boolean;
}) {
  if (rows.length === 0 && empty !== undefined) return <>{empty}</>;
  const hasDetails = cards && columns.some((c) => c.card === undefined);
  const cellClass = (c: Column<T>) => {
    if (!cards) return "";
    // Facts are joined by "·" and an empty one is left out: see td[data-card="meta"] in globals.css
    return `max-md:p-0 max-md:w-auto max-md:whitespace-normal ${CARD_CELL[c.card ?? "details"]}`;
  };
  return (
    // relative: screen-reader-only text (position: absolute) must stay inside the scroll box, or it widens the page
    <div className={`relative overflow-x-auto ${className}`}>
      <table
        aria-label={label}
        className={`w-full border-collapse text-left text-sm ${cards ? "max-md:block md:min-w-(--table-min-width)" : ""}`}
        style={cards ? ({ "--table-min-width": `${minWidth}px` } as CSSProperties) : { minWidth }}
      >
        <thead className={cards ? "max-md:hidden" : undefined}>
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
        <tbody className={cards ? "max-md:flex max-md:flex-col max-md:gap-3 max-md:pt-1" : undefined}>
          {rows.map((row, index) => {
            const extra = expanded?.(row);
            return (
              <Fragment key={rowKey(row)}>
                <tr
                  className={`align-top ${extra ? "" : "border-b border-line"} ${
                    cards
                      ? `group/card max-md:flex max-md:flex-wrap max-md:items-start max-md:gap-x-2 max-md:gap-y-2 max-md:rounded-lg max-md:border max-md:border-line max-md:p-3 ${
                          extra ? "max-md:rounded-b-none max-md:border-b-0" : ""
                        }`
                      : ""
                  }`}
                >
                  {columns.map((c) => (
                    <td
                      key={c.key}
                      data-label={cards && typeof c.header === "string" ? c.header : undefined}
                      data-card={cards ? (c.card ?? "details") : undefined}
                      className={`px-3 py-3 first:pl-0 last:pr-0 ${c.className ?? ""} ${cellClass(c)}`}
                    >
                      {c.cell(row, index)}
                    </td>
                  ))}
                  {cards && (
                    <>
                      <CardBreak order="max-md:order-35" />
                      <CardBreak order="max-md:order-50" />
                      {hasDetails && (
                        <td className="hidden max-md:order-70 max-md:block max-md:basis-full">
                          <details>
                            <summary className="cursor-pointer select-none text-[13px] font-semibold text-muted hover:text-ink">
                              More details
                            </summary>
                          </details>
                        </td>
                      )}
                    </>
                  )}
                </tr>
                {extra && (
                  // On a card, the expanded part hangs under it as one piece
                  <tr
                    className={`border-b border-line ${
                      cards ? "max-md:-mt-3 max-md:block max-md:rounded-b-lg max-md:border-x max-md:border-line max-md:px-3 max-md:[&>td]:block" : ""
                    }`}
                  >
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
