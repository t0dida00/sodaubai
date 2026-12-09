import { BOT_STATUS_LABEL, SETTING_LABEL } from "@/lib/constants";
import type { ActivityEntry, AuditEntry } from "@/types/admin";
import { describeAction } from "../post-history";

const POST_ACTIONS = new Set(["create", "update", "state", "links", "takedown"]);

/** Plain-language description of one action of the activity log (post actions as in the post's history). */
export function describeActivity(entry: ActivityEntry): string {
  if (POST_ACTIONS.has(entry.action)) return describeAction(entry as AuditEntry);
  switch (entry.action) {
    case "settings": {
      const fields = entry.details.fields.map((f) => SETTING_LABEL[f] ?? f);
      return `Changed settings: ${fields.join(", ")}`;
    }
    case "channel.create":
      return "Added a channel";
    case "channel.update":
      return entry.details.active === false ? "Edited a channel (paused)" : "Edited a channel";
    case "bot.create":
      return "Added a bot account";
    case "bot.update":
      return entry.details.status ? `Edited a bot account (${BOT_STATUS_LABEL[entry.details.status] ?? entry.details.status})` : "Edited a bot account";
    case "news_source.create":
      return "Added a news site";
    case "news_source.update":
      return entry.details.active === false ? "Edited a news site (paused)" : "Edited a news site";
    default:
      return "Other action";
  }
}

