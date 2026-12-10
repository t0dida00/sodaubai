import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { cancelCrawls, crawlAllChannels, crawlChannel, saveChannel, setChannelActive } from "@/features/admin/actions";
import { bot, channel } from "@/test/admin-fixtures";
import { useCrawlWatchStore } from "../../store/crawl-watch-store";
import { ChannelManager } from "./channel-manager";

vi.mock("@/features/admin/actions", () => ({
  crawlAllChannels: vi.fn(),
  cancelCrawls: vi.fn(async () => ({ cancelled: 0, doneAt: 1 })),
  importChannels: vi.fn(),
  saveChannel: vi.fn(async () => ({ doneAt: 1 })),
  setChannelActive: vi.fn(async () => ({ doneAt: 1 })),
  crawlChannel: vi.fn(async () => ({ doneAt: 1 })),
}));

const BOTS = [bot(), bot({ id: 2, label: "Bot Hà Nội", status: "checkpoint" })];
const paused = channel({
  id: "hong-bien",
  name: "Hóng biến Hà Nội",
  active: false,
  lastCrawledAt: null,
  bot: { id: 2, label: "Bot Hà Nội", status: "checkpoint" },
});

describe("ChannelManager", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists channels with their crawl status and post counts", () => {
    render(<ChannelManager channels={[channel(), paused]} bots={BOTS} defaultInterval={60} />);
    const [, first, second] = within(screen.getByRole("table", { name: "Source channels" })).getAllByRole("row");
    const headers = within(screen.getByRole("table")).getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["#", "Channel", "Bot", "Status", "Last crawled", "Posts", "Actions"]);
    // the assigned crawler account; its status only when it is not running
    expect(within(first).getAllByRole("cell")[2]).toHaveTextContent(/^Bot Sài Gòn 1$/);
    expect(within(second).getAllByRole("cell")[2]).toHaveTextContent("Bot Hà NộiCheckpoint");
    expect(within(first).getAllByRole("cell")[0]).toHaveTextContent("1");
    expect(within(second).getAllByRole("cell")[0]).toHaveTextContent("2");
    expect(first).toHaveTextContent("Review Sài Gòn");
    expect(first).toHaveTextContent("Tracked");
    expect(first).toHaveTextContent("12 (2 to review)");
    expect(second).toHaveTextContent("Paused");
    expect(second).toHaveTextContent("Never");
    expect(screen.getByText("1 tracked · 2 channels")).toBeInTheDocument();
  });

  it("pauses a channel keeping its other fields", async () => {
    const user = userEvent.setup();
    render(<ChannelManager channels={[channel()]} bots={BOTS} defaultInterval={60} />);
    const row = screen.getAllByRole("row")[1];
    const pause = within(row).getByRole("button", { name: "Pause" });
    expect(pause).toHaveAccessibleDescription("Review Sài Gòn");
    await user.click(pause);
    expect(setChannelActive).toHaveBeenCalledWith("review-sai-gon", {
      name: "Review Sài Gòn",
      url: "https://facebook.com/groups/reviewsaigon",
      externalId: "",
      members: 12400,
      crawlIntervalMinutes: 60,
      active: false,
      botId: 1,
    });
  });

  it("adds a channel with the default interval prefilled, and closes the form on success", async () => {
    const user = userEvent.setup();
    render(<ChannelManager channels={[]} bots={BOTS} defaultInterval={45} />);
    expect(screen.getByText("No source channels yet")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add source channel" }));
    const form = screen.getByRole("form", { name: "Add source channel" });
    expect(within(form).getByLabelText(/Crawl interval/)).toHaveValue(45);
    expect(within(within(form).getByLabelText(/^Bot/)).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Not assigned",
      "Bot Sài Gòn 1",
      "Bot Hà Nội (Checkpoint)",
    ]);
    await user.selectOptions(within(form).getByLabelText(/^Bot/), "1");
    await user.type(within(form).getByLabelText("Channel name"), "Hội Review Cần Thơ");
    await user.type(within(form).getByLabelText(/Group, page or profile link/), "https://facebook.com/groups/review-can-tho");
    await user.click(within(form).getByRole("button", { name: "Add source channel" }));

    expect(saveChannel).toHaveBeenCalledTimes(1);
    const [id, , fd] = vi.mocked(saveChannel).mock.calls[0];
    expect(id).toBeNull();
    expect((fd as FormData).get("name")).toBe("Hội Review Cần Thơ");
    expect((fd as FormData).get("botId")).toBe("1");
    await waitFor(() => expect(screen.queryByRole("form")).not.toBeInTheDocument());
    expect(screen.getByRole("button", { name: "Add source channel" })).toBeInTheDocument();
  });

  it("adds a channel without a link: the link is optional", async () => {
    const user = userEvent.setup();
    render(<ChannelManager channels={[]} bots={BOTS} defaultInterval={60} />);
    await user.click(screen.getByRole("button", { name: "Add source channel" }));
    const form = screen.getByRole("form", { name: "Add source channel" });
    expect(within(form).getByLabelText(/Group, page or profile link/)).not.toBeRequired();
    expect(within(form).getByText("Group, page or profile link").parentElement).toHaveTextContent("optional");
    await user.type(within(form).getByLabelText("Channel name"), "Kênh thủ công");
    await user.click(within(form).getByRole("button", { name: "Add source channel" }));
    const [, , fd] = vi.mocked(saveChannel).mock.calls[0];
    expect((fd as FormData).get("url")).toBe("");
  });

  it("shows a channel without a link as plain text, still describing its row actions", () => {
    render(<ChannelManager channels={[channel({ url: "", bot: null })]} bots={BOTS} defaultInterval={60} />);
    const row = screen.getAllByRole("row")[1];
    expect(within(row).queryByRole("link")).not.toBeInTheDocument();
    expect(within(row).getAllByRole("cell")[2]).toHaveTextContent("Not assigned");
    expect(within(row).getByRole("button", { name: "Pause" })).toHaveAccessibleDescription("Review Sài Gòn");
  });

  it("keeps the form and shows the backend's message when the save is refused", async () => {
    vi.mocked(saveChannel).mockResolvedValueOnce({ error: "A channel with this name already exists" });
    const user = userEvent.setup();
    render(<ChannelManager channels={[channel()]} bots={BOTS} defaultInterval={60} />);

    await user.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Edit" }));
    const form = screen.getByRole("form", { name: "Edit channel Review Sài Gòn" });
    await user.clear(within(form).getByLabelText("Channel name"));
    await user.type(within(form).getByLabelText("Channel name"), "Hóng biến Hà Nội");
    await user.click(within(form).getByRole("button", { name: "Save changes" }));

    expect(vi.mocked(saveChannel).mock.calls[0][0]).toBe("review-sai-gon");
    expect(await within(form).findByRole("alert")).toHaveTextContent("A channel with this name already exists");
    expect(within(form).getByLabelText("Channel name")).toHaveValue("Hóng biến Hà Nội");
  });

  it("queues a crawl at once and hands it to the shell's watcher; the row shows the progress in place of its buttons", async () => {
    const user = userEvent.setup();
    const before = channel({ lastCrawl: { status: "succeeded", new: 1, message: null, finishedAt: "2026-12-08T05:00:00+07:00" } });
    const { rerender } = render(<ChannelManager channels={[before]} bots={BOTS} defaultInterval={60} />);
    const row = () => screen.getAllByRole("row")[1];

    await user.click(within(row()).getByRole("button", { name: "Crawl now" }));
    expect(crawlChannel).toHaveBeenCalledWith(before.id);
    await waitFor(() =>
      expect(useCrawlWatchStore.getState().asked).toEqual([
        { id: before.id, name: "Review Sài Gòn", previous: "2026-12-08T05:00:00+07:00" },
      ]),
    );

    // The reloaded list says the crawl waits, then runs: the progress takes the place of the row's three buttons
    rerender(<ChannelManager channels={[{ ...before, crawlState: "queued" }]} bots={BOTS} defaultInterval={60} />);
    expect(within(row()).getByRole("status")).toHaveTextContent("Waiting to crawl…");
    expect(within(row()).queryByRole("button")).not.toBeInTheDocument();
    rerender(<ChannelManager channels={[{ ...before, crawlState: "running" }]} bots={BOTS} defaultInterval={60} />);
    expect(within(row()).getByRole("status")).toHaveTextContent("Crawling…");

    // Done: the buttons are back
    rerender(<ChannelManager channels={[before]} bots={BOTS} defaultInterval={60} />);
    for (const name of ["Crawl now", "Edit", "Pause"]) expect(within(row()).getByRole("button", { name })).toBeEnabled();
  });

  it("shows a failed crawl's reason in the row", () => {
    const failed = channel({
      lastCrawl: { status: "failed", new: 0, message: "Facebook yêu cầu xác minh tài khoản (checkpoint).", finishedAt: "2026-12-08T07:00:00+07:00" },
    });
    render(<ChannelManager channels={[failed]} bots={BOTS} defaultInterval={60} />);
    expect(within(screen.getAllByRole("row")[1]).getByRole("alert")).toHaveTextContent(
      "Last crawl failed: Facebook yêu cầu xác minh tài khoản (checkpoint).",
    );
  });

  it("shows why a crawl could not be queued next to the row, without a toast", async () => {
    const user = userEvent.setup();
    vi.mocked(crawlChannel).mockResolvedValueOnce({ error: "The crawler is turned off in Settings" });
    render(<ChannelManager channels={[channel()]} bots={BOTS} defaultInterval={60} />);
    const row = screen.getAllByRole("row")[1];
    await user.click(within(row).getByRole("button", { name: "Crawl now" }));
    expect(await within(row).findByRole("alert")).toHaveTextContent("The crawler is turned off in Settings");
    expect(useToastStore.getState().toasts).toEqual([]);
    expect(useCrawlWatchStore.getState().asked).toEqual([]);
  });

  it("offers no crawl for a paused channel or a channel without a bot", () => {
    render(<ChannelManager channels={[paused, channel({ id: "no-bot", name: "Không bot", bot: null })]} bots={BOTS} defaultInterval={60} />);
    expect(screen.queryByRole("button", { name: "Crawl now" })).not.toBeInTheDocument();
  });

  // A pass stuck on one channel would otherwise hold the list for five minutes a channel
  it("stops every crawl from one button, and says how many", async () => {
    const user = userEvent.setup();
    vi.mocked(cancelCrawls).mockResolvedValue({ cancelled: 2, doneAt: 1 });
    render(
      <ChannelManager
        channels={[
          channel({ id: "busy", name: "Đang quét", crawlState: "running" }),
          channel({ id: "waiting", name: "Chờ quét", crawlState: "queued" }),
          channel({ id: "idle", name: "Rảnh" }),
        ]}
        bots={[]}
        defaultInterval={60}
      />,
    );
    const button = screen.getByRole("button", { name: /Cancel all/ });
    expect(button).toHaveTextContent("Cancel all (2)");
    await user.click(button);
    expect(cancelCrawls).toHaveBeenCalled();
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Stopped 2 crawls");
  });

  it("offers nothing to cancel while no channel is being crawled", () => {
    render(<ChannelManager channels={[channel()]} bots={[]} defaultInterval={60} />);
    expect(screen.queryByRole("button", { name: /Cancel all/ })).not.toBeInTheDocument();
  });

  it("shows the backend's message when the crawls could not be stopped", async () => {
    const user = userEvent.setup();
    vi.mocked(cancelCrawls).mockResolvedValue({ error: "This server does not run the crawler." });
    render(
      <ChannelManager channels={[channel({ id: "busy", crawlState: "running" })]} bots={[]} defaultInterval={60} />,
    );
    await user.click(screen.getByRole("button", { name: /Cancel all/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent("does not run the crawler");
  });

  it("queues every tracked channel with a bot from one button, and says how many", async () => {
    const user = userEvent.setup();
    vi.mocked(crawlAllChannels).mockResolvedValue({ queued: 2, doneAt: 1 });
    render(
      <ChannelManager
        channels={[
          channel(),
          channel({ id: "b", name: "Nhóm B" }),
          channel({ id: "paused", name: "Tạm dừng", active: false }),
          channel({ id: "nobot", name: "Chưa có bot", bot: null }),
          channel({ id: "busy", name: "Đang quét", crawlState: "running" }),
        ]}
        bots={[]}
        defaultInterval={60}
      />,
    );
    const button = screen.getByRole("button", { name: /Crawl all/ });
    expect(button).toHaveTextContent("Crawl all (2)");
    await user.click(button);
    expect(crawlAllChannels).toHaveBeenCalled();
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Crawling 2 channels, one after another");
    // Both queued channels are followed by the shell's progress toasts
    expect(useCrawlWatchStore.getState().asked.map((c) => c.id)).toEqual(["review-sai-gon", "b"]);
  });

  it("shows why queueing every channel failed, without a toast", async () => {
    const user = userEvent.setup();
    vi.mocked(crawlAllChannels).mockResolvedValue({ error: "Crawling is switched off in the settings" });
    render(<ChannelManager channels={[channel()]} bots={[]} defaultInterval={60} />);
    await user.click(screen.getByRole("button", { name: /Crawl all/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Crawling is switched off in the settings");
  });

  it("has no Crawl all button when no channel is ready", () => {
    render(<ChannelManager channels={[channel({ active: false })]} bots={[]} defaultInterval={60} />);
    expect(screen.queryByRole("button", { name: /Crawl all/ })).not.toBeInTheDocument();
  });
});
