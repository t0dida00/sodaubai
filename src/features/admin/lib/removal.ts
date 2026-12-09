import { REMOVAL_REASON_LABEL } from "@/lib/constants";
import type { Removal } from "@/types/admin";

/** "False information — the shop owner emailed": why a post was taken down, with the note when there is one. */
export function removalText(r: Removal) {
  const label = r.reason ? REMOVAL_REASON_LABEL[r.reason] : "";
  return r.note ? `${label} — ${r.note}` : label;
}
