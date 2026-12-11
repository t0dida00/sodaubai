import { CHECK_PLATFORMS } from "@/types/admin";
import type { BotInput, ChannelInput, LinkInput, NewsSourceInput, NewPostInput, PostUpdate, Settings } from "@/types/admin";
import { CATEGORY_LABEL } from "@/lib/constants";
import type { Category, VerifyStatus } from "@/types/post";

/*
 * Turns the admin forms into the admin API's input. Only shapes the data: the backend validates it and answers with
 * a Vietnamese message the form shows as is.
 */

const text = (fd: FormData, name: string) => String(fd.get(name) ?? "").trim();

/**
 * Topics and tags are one thing: a post's tags are its topics written as labels (["lua-dao"] → ["Lừa đảo"], shown
 * "#Lừa đảo"). There is no separate tag field in the forms.
 */
export function topicTags(categories: string[]) {
  return categories.map((c) => CATEGORY_LABEL[c as Category] ?? c);
}

/** Reads the post edit form (features/admin/components/review-workspace). */
export function parsePostForm(fd: FormData): PostUpdate {
  const subjectName = text(fd, "subjectName");
  const subjectKind = text(fd, "subjectKind");
  const categories = fd.getAll("categories").map(String);
  return {
    // Both empty → the post is about an incident, not a named shop/brand/figure
    subject: subjectName || subjectKind ? { name: subjectName, kind: subjectKind } : null,
    location: text(fd, "location"),
    summary: text(fd, "summary"),
    tags: topicTags(categories),
    categories,
    status: text(fd, "status") as VerifyStatus,
  };
}

/** A news link row as edited in the form; the date is a yyyy-mm-dd string from <input type="date">. */
export interface LinkDraft {
  title: string;
  publisher: string;
  url: string;
  date: string;
}

/** yyyy-mm-dd in Vietnam time → ISO 8601 instant at the start of that day; no date → null (the backend rejects it). */
export function dateToIso(date: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00+07:00` : null;
}

/** ISO 8601 instant → yyyy-mm-dd of that day in Vietnam time, for <input type="date">. */
export function isoToDate(iso: string) {
  // en-CA formats dates as yyyy-mm-dd
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).format(new Date(iso));
}

export function toLinkInputs(rows: LinkDraft[]): LinkInput[] {
  return rows
    .map((r) => ({ title: r.title.trim(), publisher: r.publisher.trim(), url: r.url.trim(), date: r.date }))
    .filter((r) => r.title || r.publisher || r.url || r.date)
    .map((r) => ({ title: r.title, publisher: r.publisher, url: r.url, publishedAt: dateToIso(r.date) }));
}

/** yyyy-mm-ddThh:mm from <input type="datetime-local">, read as Vietnam time → ISO 8601; empty → null. */
export function dateTimeToIso(value: string) {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value) ? `${value}:00+07:00` : null;
}

/** "1.200" / "1,5" → number; anything else → NaN, which the backend reports as invalid. */
const number = (fd: FormData, name: string) => {
  const value = text(fd, name);
  return value === "" ? NaN : Number(value.replace(",", "."));
};

/** Reads the manual post form (features/admin/components/new-post-form). */
export function parseNewPostForm(fd: FormData): NewPostInput {
  const newCategories = fd.getAll("categories").map(String);
  return {
    groupId: text(fd, "groupId"),
    url: text(fd, "url"),
    postedAt: dateTimeToIso(text(fd, "postedAt")),
    content: text(fd, "content"),
    summary: text(fd, "summary"),
    location: text(fd, "location"),
    categories: newCategories,
    tags: topicTags(newCategories),
  };
}

/** Reads the channel form; `members` may be typed with thousands separators ("12.400"). */
export function parseChannelForm(fd: FormData): ChannelInput {
  return {
    name: text(fd, "name"),
    url: text(fd, "url"),
    externalId: text(fd, "externalId"),
    members: Number(text(fd, "members").replace(/[.,\s]/g, "") || 0),
    crawlIntervalMinutes: number(fd, "crawlIntervalMinutes"),
    active: fd.get("active") === "on",
    // "" is the "Not assigned" option
    botId: text(fd, "botId") ? Number(text(fd, "botId")) : null,
  };
}

export function parseNewsSourceForm(fd: FormData): NewsSourceInput {
  return { name: text(fd, "name"), domain: text(fd, "domain"), active: fd.get("active") === "on" };
}

export function parseBotForm(fd: FormData): BotInput {
  return {
    label: text(fd, "label"),
    account: text(fd, "account"),
    secretRef: text(fd, "secretRef"),
    status: text(fd, "status") === "active" ? "active" : "paused",
  };
}

export function parseSettingsForm(fd: FormData): Settings {
  return {
    automationEnabled: fd.get("automationEnabled") === "on",
    crawlEnabled: fd.get("crawlEnabled") === "on",
    hfModel: text(fd, "hfModel"),
    defaultCrawlIntervalMinutes: number(fd, "defaultCrawlIntervalMinutes"),
    searchLogRetentionDays: number(fd, "searchLogRetentionDays"),
    telegramEnabled: fd.get("telegramEnabled") === "on",
    telegramChatId: text(fd, "telegramChatId"),
    siteUrl: text(fd, "siteUrl").replace(/\/+$/, ""),
    // Unchecked boxes send nothing, so the platforms left out are simply absent.
    checkPlatforms: CHECK_PLATFORMS.filter((p) => fd.getAll("checkPlatforms").includes(p)),
  };
}
