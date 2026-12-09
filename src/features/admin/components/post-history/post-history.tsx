import { DataTable, type Column } from "@/components/ui/data-table";
import {
  ADMIN_STATE_LABEL,
  DRAFT_PATIENCE_HOURS,
  FIELD_LABEL,
  SYSTEM_ACTOR,
  TAKEDOWN_STATUS_LABEL,
} from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import type { AuditEntry } from "@/types/admin";
import { removalText } from "../../lib/removal";

/** Plain-language description of one editorial action. */
export function describeAction(entry: AuditEntry) {
  switch (entry.action) {
    case "state":
      if (entry.details.auto && entry.details.to === "rejected") {
        return `Rejected automatically: nobody handled it within ${DRAFT_PATIENCE_HOURS} hours`;
      }
      return (
        `Moved from “${ADMIN_STATE_LABEL[entry.details.from]}” to “${ADMIN_STATE_LABEL[entry.details.to]}”` +
        // Done from the editors' Telegram chat, not the admin
        (entry.details.via === "telegram" ? " from Telegram" : "") +
        // Taken down with a reason: say which
        (entry.details.reason
          ? `. Reason: ${removalText({ reason: entry.details.reason, note: entry.details.note ?? "" })}`
          : "")
      );
    case "update": {
      const fields = entry.details.fields.map((f) => FIELD_LABEL[f] ?? f);
      return fields.length
        ? `Edited ${fields.join(", ")}`
        : "Saved, no changes";
    }
    case "links":
      return entry.details.count
        ? `Updated news sources (${entry.details.count} link${entry.details.count === 1 ? "" : "s"})`
        : "Removed all news sources";
    case "takedown":
      return `Revoke request: ${TAKEDOWN_STATUS_LABEL[entry.details.status] ?? entry.details.status}`;
    case "create":
      return entry.details.origin === "manual"
        ? "Posted manually (draft)"
        : "Created";
    default:
      return "Other action";
  }
}

const COLUMNS: Column<AuditEntry>[] = [
  {
    key: "action",
    header: "Action",
    cell: (e) => <span className="text-ink">{describeAction(e)}</span>,
  },
  {
    key: "editor",
    header: "By",
    className: "w-[160px]",
    cell: (e) => <span className="text-muted">{e.editor || SYSTEM_ACTOR}</span>,
  },
  {
    key: "at",
    header: "Time",
    className: "w-[150px] whitespace-nowrap",
    cell: (e) => (
      <time dateTime={e.at} className="tabular-nums text-muted">
        {formatDateTime(e.at)}
      </time>
    ),
  },
];

/** Editorial history of a post, newest first. */
export function PostHistory({ history }: { history: AuditEntry[] }) {
  return (
    <DataTable
      label="History"
      columns={COLUMNS}
      rows={history}
      rowKey={(e) => `${e.at}-${e.action}-${e.editor}`}
      empty={
        <p className="mt-3 text-sm text-muted">
          No actions on this post yet.
        </p>
      }
      minWidth={560}
      className="mt-1"
    />
  );
}
