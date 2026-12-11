import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { checkBot, loginBot, saveBot, setBotStatus } from "@/features/admin/actions";
import { bot } from "@/test/admin-fixtures";
import { BotManager } from "./bot-manager";

vi.mock("@/features/admin/actions", () => ({
  saveBot: vi.fn(async () => ({ doneAt: 1 })),
  setBotStatus: vi.fn(async () => ({ doneAt: 1 })),
  loginBot: vi.fn(async () => ({ doneAt: 1 })),
  checkBot: vi.fn(async () => ({ check: { loggedIn: true, status: "active", message: "The account is still logged in." }, doneAt: 1 })),
  importBots: vi.fn(async () => ({})),
}));

const blocked = bot({
  id: 2,
  label: "Bot Hà Nội",
  account: "",
  secretRef: "crawler/fb-hanoi",
  status: "checkpoint",
  statusMessage: "Facebook yêu cầu xác minh tài khoản",
});

describe("BotManager", () => {
  // A session can expire or hit a checkpoint at any time; without this button that only
  // shows up when the next crawl fails.
  it("checks whether an account is still logged in, and says what it found", async () => {
    const user = userEvent.setup();
    render(<BotManager bots={[bot()]} />);

    await user.click(screen.getByRole("button", { name: "Check login" }));

    expect(checkBot).toHaveBeenCalledWith(1);
    await waitFor(() => expect(useToastStore.getState().toasts.at(-1)?.message).toBe("The account is still logged in."));
  });

  it("reports a session that is gone", async () => {
    const user = userEvent.setup();
    vi.mocked(checkBot).mockResolvedValueOnce({
      check: { loggedIn: false, status: "error", message: "The login session is gone: the account must be logged in again." },
      doneAt: 1,
    });
    render(<BotManager bots={[bot()]} />);

    await user.click(screen.getByRole("button", { name: "Check login" }));

    await waitFor(() => expect(useToastStore.getState().toasts.at(-1)?.message).toMatch(/session is gone/));
  });

  it("shows the backend's message when the check could not run", async () => {
    const user = userEvent.setup();
    vi.mocked(checkBot).mockResolvedValueOnce({ error: "A crawl is running, try again in a few minutes" });
    render(<BotManager bots={[bot()]} />);

    await user.click(screen.getByRole("button", { name: "Check login" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("A crawl is running");
  });

  beforeEach(() => vi.clearAllMocks());

  it("shows #, account, bot name, status, secret, last used and last updated", () => {
    render(<BotManager bots={[blocked, bot()]} />);
    const table = screen.getByRole("table", { name: "Bot accounts" });
    expect(within(table).getAllByRole("columnheader").map((h) => h.textContent)).toEqual([
      "#",
      "Account",
      "Bot name",
      "Status",
      "Secret",
      "Last used",
      "Last updated",
      "Actions",
    ]);
    const [, first, second] = within(table).getAllByRole("row");
    const cells = within(second).getAllByRole("cell").map((c) => c.textContent);
    expect(cells.slice(0, 7)).toEqual([
      "2",
      "sodaubai.saigon.1",
      "Bot Sài Gòn 1",
      "Active",
      "crawler/fb-saigon-1",
      "21:40 · 06/12/2026",
      "08:00 · 06/12/2026",
    ]);
    // no account name filled in
    expect(within(first).getAllByRole("cell")[1]).toHaveTextContent("—");
    expect(first).toHaveTextContent("Bot Hà Nội");
    expect(first).toHaveTextContent("Checkpoint");
    expect(first).toHaveTextContent("crawler/fb-hanoi");
    expect(first).toHaveTextContent("Facebook yêu cầu xác minh tài khoản");
    expect(second).toHaveTextContent("Active");
  });

  it("pauses an active account right away", async () => {
    const user = userEvent.setup();
    render(<BotManager bots={[bot()]} />);
    await user.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Pause" }));
    expect(setBotStatus).toHaveBeenCalledWith(1, {
      label: "Bot Sài Gòn 1",
      account: "sodaubai.saigon.1",
      secretRef: "crawler/fb-saigon-1",
      status: "paused",
    });
  });

  it("asks for confirmation before re-activating an account the crawler stopped", async () => {
    const user = userEvent.setup();
    render(<BotManager bots={[blocked]} />);
    await user.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Activate" }));
    expect(setBotStatus).not.toHaveBeenCalled();

    const confirm = screen.getByRole("group", { name: "Confirm reactivation" });
    expect(confirm).toHaveTextContent("Verified the account again on the crawler machine?");
    await user.click(within(confirm).getByRole("button", { name: "Reactivate" }));
    expect(setBotStatus).toHaveBeenCalledWith(2, {
      label: "Bot Hà Nội",
      account: "",
      secretRef: "crawler/fb-hanoi",
      status: "active",
    });
  });

  it("adds an account (bot name, optional account name, secret name) and shows the backend's refusal", async () => {
    vi.mocked(saveBot).mockResolvedValueOnce({
      error: "Enter only the secret's name on the crawler machine (letters, digits, . _ - /); never paste a cookie or a password",
    });
    const user = userEvent.setup();
    render(<BotManager bots={[]} />);
    await user.click(screen.getByRole("button", { name: "Add account" }));
    const form = screen.getByRole("form", { name: "Add account" });
    expect(within(form).getByText(/Never paste a cookie or a password here/)).toBeInTheDocument();

    expect(within(form).getByLabelText(/Account/)).not.toBeRequired();
    await user.type(within(form).getByLabelText("Bot name"), "Bot mới");
    await user.type(within(form).getByLabelText(/Account/), "sodaubai.moi");
    await user.type(within(form).getByLabelText("Secret name"), "c_user=1; xs=abc");
    await user.click(within(form).getByRole("button", { name: "Add account" }));

    const [id, , fd] = vi.mocked(saveBot).mock.calls[0];
    expect(id).toBeNull();
    expect(Object.fromEntries(fd as FormData)).toEqual({
      status: "paused",
      label: "Bot mới",
      account: "sodaubai.moi",
      secretRef: "c_user=1; xs=abc",
    });
    expect(await within(form).findByRole("alert")).toHaveTextContent("never paste a cookie or a password");
  });

  it("closes the edit form after a save, even though the saved row arrives before the action returns", async () => {
    const user = userEvent.setup();
    const before = bot();
    const { rerender } = render(<BotManager bots={[before]} />);
    // Like the real server action: the refreshed list is rendered first, which remounts the form (its key changes)
    vi.mocked(saveBot).mockImplementationOnce(async () => {
      rerender(<BotManager bots={[{ ...before, label: "Bot đổi tên", updatedAt: "2026-12-08T05:30:00+07:00" }]} />);
      return { doneAt: 1 };
    });

    await user.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Edit" }));
    const form = screen.getByRole("form", { name: `Edit account ${before.label}` });
    await user.clear(within(form).getByLabelText("Bot name"));
    await user.type(within(form).getByLabelText("Bot name"), "Bot đổi tên");
    await user.click(within(form).getByRole("button", { name: "Save changes" }));

    expect(await screen.findByText("Bot đổi tên")).toBeInTheDocument();
    expect(screen.queryByRole("form")).not.toBeInTheDocument();
    expect(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Edit" })).toBeInTheDocument();
  });

  it("warns that editing a stopped account saves it as paused", async () => {
    const user = userEvent.setup();
    render(<BotManager bots={[blocked]} />);
    await user.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Edit" }));
    expect(screen.getByText("Saving moves the account to Paused.")).toBeInTheDocument();
  });

  it("opens the login window on the crawler's machine and waits for the person to log in", async () => {
    const user = userEvent.setup();
    let finish!: (state: { doneAt?: number; error?: string }) => void;
    vi.mocked(loginBot).mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    render(<BotManager bots={[bot()]} />);
    const row = screen.getAllByRole("row")[1];

    await user.click(within(row).getByRole("button", { name: "Log in" }));
    expect(loginBot).toHaveBeenCalledWith(bot().id);
    // While waiting, the row says where to log in and offers nothing else
    expect(await within(row).findByRole("status")).toHaveTextContent("Log in in the Chrome window that just opened on the crawler machine");
    expect(within(row).queryByRole("button")).not.toBeInTheDocument();

    finish({ doneAt: 1 });
    await waitFor(() => expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(["Account logged in"]));
    expect(within(row).getByRole("button", { name: "Log in" })).toBeInTheDocument();
  });

  it("shows why the login did not finish", async () => {
    const user = userEvent.setup();
    vi.mocked(loginBot).mockResolvedValueOnce({ error: "Login not finished: the window was closed or the wait ran out" });
    render(<BotManager bots={[bot()]} />);
    const row = screen.getAllByRole("row")[1];
    await user.click(within(row).getByRole("button", { name: "Log in" }));
    expect(await within(row).findByRole("alert")).toHaveTextContent("Login not finished");
    expect(useToastStore.getState().toasts).toEqual([]);
  });
});
