import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { importNewsSources } from "@/features/admin/actions";
import { NewsSourceCsv } from "./news-source-csv";

vi.mock("@/features/admin/actions", () => ({ importNewsSources: vi.fn(async () => ({ created: 1, doneAt: 1 })) }));

describe("NewsSourceCsv", () => {
  it("exports the news sites, offers their sample file, and imports a chosen file", async () => {
    const user = userEvent.setup();
    render(<NewsSourceCsv count={2} />);
    await user.click(screen.getByRole("button", { name: /Import \/ Export/ }));
    const menu = screen.getByRole("menu");
    expect(within(menu).getByRole("menuitem", { name: "Export CSV" })).toHaveAttribute("href", "/admin/news-sources/export");
    const sample = within(menu).getByRole("menuitem", { name: "Download sample file" });
    expect(sample).toHaveAttribute("download", "news-sites-sample.csv");
    expect(decodeURIComponent(sample.getAttribute("href")!)).toContain("Site,Domain,Status");
    await user.keyboard("{Escape}");
    await user.upload(screen.getByLabelText("CSV file of news sites to import"), new File(["name,domain\nA,a.vn\n"], "sites.csv"));
    expect(importNewsSources).toHaveBeenCalled();
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Imported 1 news site");
  });
});
