import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { saveSettings, saveTelegramToken, testTelegram } from "@/features/admin/actions";
import { settings } from "@/test/admin-fixtures";
import { SettingsForm } from "./settings-form";

vi.mock("@/features/admin/actions", () => ({
  saveSettings: vi.fn(async () => ({ doneAt: 1 })),
  saveTelegramToken: vi.fn(async () => ({ doneAt: 1 })),
  testTelegram: vi.fn(async () => ({ doneAt: 1 })),
}));
// AI features are off by default (lib/features.ts); a test can switch them on
const features = vi.hoisted(() => ({ AI_ENABLED: false }));
vi.mock("@/lib/features", () => features);

const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

describe("SettingsForm", () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => {
    features.AI_ENABLED = false;
  });

  it("hides the AI fields while AI is disabled and sends their saved values back unchanged", async () => {
    const user = userEvent.setup();
    render(<SettingsForm settings={settings({ hfModel: "org/model" })} />);
    expect(screen.queryByLabelText(/Turn on AI Automation/)).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Model Hugging Face/)).not.toBeInTheDocument();
    expect(screen.queryByText(/tin cậy/)).not.toBeInTheDocument();

    await user.click(screen.getByLabelText(/Crawl new posts/));
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    const fd = vi.mocked(saveSettings).mock.calls[0][1] as FormData;
    expect(Object.fromEntries(fd)).toEqual({
      automationEnabled: "on",
      hfModel: "org/model",
      defaultCrawlIntervalMinutes: "60",
      searchLogRetentionDays: "90",
      telegramEnabled: "on",
      telegramChatId: "",
      siteUrl: "",
      // fromEntries keeps the last of a repeated name; the whole list has its own test
      checkPlatforms: "threads",
    });
  });


  it("starts from the saved values and submits every field (AI enabled)", async () => {
    features.AI_ENABLED = true;
    const user = userEvent.setup();
    render(<SettingsForm settings={settings({ crawlEnabled: false, updatedAt: "2026-12-06T22:00:00+07:00" })} />);
    expect(screen.getByLabelText(/Turn on AI Automation/)).toBeChecked();
    expect(screen.getByLabelText(/Crawl new posts/)).not.toBeChecked();
    expect(screen.getByText(/Last saved/)).toHaveTextContent("22:00 · 06/12/2026");

    await user.type(screen.getByLabelText(/Model Hugging Face/), "org/model");
    await user.click(screen.getByRole("button", { name: "Save settings" }));

    const fd = vi.mocked(saveSettings).mock.calls[0][1] as FormData;
    expect(Object.fromEntries(fd)).toEqual({
      automationEnabled: "on",
      hfModel: "org/model",
      defaultCrawlIntervalMinutes: "60",
      searchLogRetentionDays: "90",
      telegramEnabled: "on",
      telegramChatId: "",
      siteUrl: "",
      // fromEntries keeps the last of a repeated name; the whole list has its own test
      checkPlatforms: "threads",
    });
    await waitFor(() => expect(toasts()).toEqual(["Settings saved"]));
  });

  it("keeps the typed value and shows the backend's message when refused", async () => {
    vi.mocked(saveSettings).mockResolvedValueOnce({ error: "Search keywords must be kept between 7 and 365 days" });
    const user = userEvent.setup();
    render(<SettingsForm settings={settings()} />);
    const days = screen.getByLabelText(/Keep search keywords/);
    await user.clear(days);
    await user.type(days, "3");
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Search keywords must be kept between 7 and 365 days");
    expect(toasts()).toEqual([]);
    expect(days).toHaveValue(3);
  });

  it("saves the Telegram switch, chat id and site address with the other settings", async () => {
    const user = userEvent.setup();
    render(<SettingsForm settings={settings({ telegramEnabled: false })} />);
    await user.click(screen.getByLabelText(/Turn on Telegram notifications/));
    await user.type(screen.getByRole("textbox", { name: /^Chat ID/ }), "-100123");
    await user.type(screen.getByLabelText(/Site address/), "https://sodaubai.vn");
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    await vi.waitFor(() => expect(saveSettings).toHaveBeenCalled());
    const fd = vi.mocked(saveSettings).mock.calls.at(-1)![1] as FormData;
    expect(fd.get("telegramEnabled")).toBe("on");
    expect(fd.get("telegramChatId")).toBe("-100123");
    expect(fd.get("siteUrl")).toBe("https://sodaubai.vn");
  });

  // "Check" on a post request only reads a link from a platform ticked here; any other
  // site is refused at once, without opening a browser for it.
  it("saves which platforms a suggested link may be read from", async () => {
    const user = userEvent.setup();
    render(<SettingsForm settings={settings({ checkPlatforms: ["facebook", "threads"] })} />);
    // Both start ticked, from the saved values.
    expect(screen.getByRole("checkbox", { name: "Facebook" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Threads" })).toBeChecked();

    await user.click(screen.getByRole("checkbox", { name: "Facebook" }));
    await user.click(screen.getByRole("button", { name: "Save settings" }));
    await vi.waitFor(() => expect(saveSettings).toHaveBeenCalled());
    const fd = vi.mocked(saveSettings).mock.calls.at(-1)![1] as FormData;
    // An unticked box sends nothing, so only Threads is left.
    expect(fd.getAll("checkPlatforms")).toEqual(["threads"]);
  });

  it("saves the bot token on its own without ever showing it, removes it, and sends a test message", async () => {
    const user = userEvent.setup();
    const { rerender } = render(<SettingsForm settings={settings()} />);
    expect(screen.getByText(/No token yet/)).toBeInTheDocument();
    const input = screen.getByLabelText(/Bot token/);
    expect(input).toHaveAttribute("type", "password");
    await user.type(input, "123:abc");
    await user.click(screen.getByRole("button", { name: "Save token" }));
    expect(saveTelegramToken).toHaveBeenCalledWith("123:abc");
    await vi.waitFor(() => expect(input).toHaveValue(""));

    rerender(<SettingsForm settings={settings({ telegramTokenSet: true })} />);
    expect(screen.getByText(/A token is saved/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Delete token" }));
    expect(saveTelegramToken).toHaveBeenLastCalledWith("");

    vi.mocked(testTelegram).mockResolvedValueOnce({ error: "Telegram did not accept the message: wrong token" });
    await user.click(screen.getByRole("button", { name: "Send a test message" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("wrong token");
  });
});
