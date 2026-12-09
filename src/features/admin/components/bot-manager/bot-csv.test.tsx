import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { importBots } from "../../actions";
import { BotCsv } from "./bot-csv";

vi.mock("../../actions", () => ({ importBots: vi.fn() }));
vi.mock("@/components/ui/toast", () => ({ toast: vi.fn() }));
afterEach(() => vi.mocked(importBots).mockReset());

describe("BotCsv", () => {
  it("offers the export, the import and the sample file in one menu", async () => {
    const user = userEvent.setup();
    render(<BotCsv count={2} />);
    await user.click(screen.getByRole("button", { name: /import \/ export/i }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Export CSV" })).toHaveAttribute("href", "/admin/bots/export");
    const sample = within(menu).getByRole("menuitem", { name: "Download sample file" });
    expect(sample).toHaveAttribute("download", "bot-accounts-sample.csv");
    expect(decodeURIComponent(sample.getAttribute("href") ?? "")).toContain("Account,Bot name,Secret");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("has nothing to export without accounts", async () => {
    const user = userEvent.setup();
    render(<BotCsv count={0} />);
    await user.click(screen.getByRole("button", { name: /import \/ export/i }));
    expect(screen.getByRole("menuitem", { name: "Export CSV" })).toHaveAttribute("aria-disabled", "true");
  });

  it("lists the refused lines of an import", async () => {
    vi.mocked(importBots).mockResolvedValue({ errors: [{ line: 3, message: "A bot with this name already exists" }] });
    const user = userEvent.setup();
    render(<BotCsv count={1} />);
    await user.upload(screen.getByLabelText("CSV file of bot accounts to import"), new File(["label,secret_ref\n"], "bots.csv", { type: "text/csv" }));
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("Nothing was imported: 1 line to fix");
    expect(alert).toHaveTextContent("Line 3: A bot with this name already exists");
    expect(alert).toHaveTextContent("Account, Bot name, Secret (Bot name and Secret are required)");
  });
});
