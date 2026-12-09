import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { importChannels } from "@/features/admin/actions";
import { ChannelCsv } from "./channel-csv";

vi.mock("@/features/admin/actions", () => ({ importChannels: vi.fn() }));

const file = () => new File(["name\nNhóm A\n"], "channels.csv", { type: "text/csv" });
const openMenu = async (user: ReturnType<typeof userEvent.setup>) => {
  await user.click(screen.getByRole("button", { name: /Import \/ Export/ }));
  return screen.getByRole("menu", { name: "Import / Export" });
};

describe("ChannelCsv", () => {
  beforeEach(() => vi.mocked(importChannels).mockReset());

  it("opens one menu with Export CSV, Import CSV and the sample file, and closes it with Esc", async () => {
    const user = userEvent.setup();
    render(<ChannelCsv count={3} />);
    const button = screen.getByRole("button", { name: /Import \/ Export/ });
    expect(button).toHaveAttribute("aria-expanded", "false");
    const menu = await openMenu(user);
    expect(button).toHaveAttribute("aria-expanded", "true");
    expect(within(menu).getAllByRole("menuitem").map((i) => i.textContent?.trim())).toEqual(["Export CSV", "Import CSV", "Download sample file"]);
    expect(within(menu).getByRole("menuitem", { name: "Export CSV" })).toHaveAttribute("href", "/admin/channels/export");
    expect(within(menu).getByRole("menuitem", { name: "Export CSV" })).toHaveFocus();
    const sample = within(menu).getByRole("menuitem", { name: "Download sample file" });
    expect(sample).toHaveAttribute("download", "channels-sample.csv");
    expect(decodeURIComponent(sample.getAttribute("href")!)).toContain("Channel,Link,Group ID,Members,Crawl interval,Bot");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("offers no export while there are no channels", async () => {
    const user = userEvent.setup();
    render(<ChannelCsv count={0} />);
    const menu = await openMenu(user);
    const exportItem = within(menu).getByRole("menuitem", { name: "Export CSV" });
    expect(exportItem).toHaveAttribute("aria-disabled", "true");
    expect(exportItem).not.toHaveAttribute("href");
  });

  it("sends the chosen file to the import, confirming with a toast", async () => {
    const user = userEvent.setup();
    vi.mocked(importChannels).mockResolvedValue({ created: 2, doneAt: 1 });
    render(<ChannelCsv count={1} />);
    const menu = await openMenu(user);
    await user.click(within(menu).getByRole("menuitem", { name: "Import CSV" }));
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    await user.upload(screen.getByLabelText("CSV file of channels to import"), file());
    const sent = vi.mocked(importChannels).mock.calls[0][0];
    expect((sent.get("file") as File).name).toBe("channels.csv");
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Imported 2 channels");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("lists the refused lines until closed", async () => {
    const user = userEvent.setup();
    vi.mocked(importChannels).mockResolvedValue({ errors: [{ line: 3, message: "A channel with this name already exists" }, { line: 5, message: "No bot account is named “X”" }] });
    render(<ChannelCsv count={1} />);
    await user.upload(screen.getByLabelText("CSV file of channels to import"), file());
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("Nothing was imported: 2 lines to fix");
    expect(within(alert).getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "Line 3: A channel with this name already exists",
      "Line 5: No bot account is named “X”",
    ]);
    await user.click(within(alert).getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("shows a problem with the file as a whole", async () => {
    const user = userEvent.setup();
    vi.mocked(importChannels).mockResolvedValue({ error: "The file is larger than 1 MB" });
    render(<ChannelCsv count={1} />);
    await user.upload(screen.getByLabelText("CSV file of channels to import"), file());
    expect(screen.getByRole("alert")).toHaveTextContent("The file is larger than 1 MB");
  });
});
