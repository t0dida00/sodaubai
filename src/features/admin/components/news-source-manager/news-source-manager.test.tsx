import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { saveNewsSource, setNewsSourceActive } from "@/features/admin/actions";
import { newsSource } from "@/test/admin-fixtures";
import { NewsSourceManager } from "./news-source-manager";

vi.mock("@/features/admin/actions", () => ({
  importNewsSources: vi.fn(),
  saveNewsSource: vi.fn(async () => ({ doneAt: 1 })),
  setNewsSourceActive: vi.fn(async () => ({ doneAt: 1 })),
}));

const paused = newsSource({ id: 2, name: "Đài mẫu Truyền hình", domain: "dai-mau.vn", active: false, links: 0 });

describe("NewsSourceManager", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists sources numbered, with their domain, status and cited links", () => {
    render(<NewsSourceManager sources={[newsSource(), paused]} />);
    const [, first, second] = within(screen.getByRole("table", { name: "News sites" })).getAllByRole("row");
    const headers = within(screen.getByRole("table")).getAllByRole("columnheader").map((h) => h.textContent);
    expect(headers).toEqual(["#", "Site", "Status", "Articles", "Actions"]);
    expect(within(first).getAllByRole("cell")[0]).toHaveTextContent("1");
    expect(within(first).getByRole("link", { name: "Báo mẫu Tin nhanh" })).toHaveAttribute("href", "https://example.com");
    expect(first).toHaveTextContent("example.com");
    expect(first).toHaveTextContent("In use");
    expect(first).toHaveTextContent("4");
    expect(second).toHaveTextContent("Paused");
    expect(within(second).getByRole("button", { name: "Use again" })).toBeInTheDocument();
    expect(screen.getByText("1 in use · 2 sites")).toBeInTheDocument();
  });

  it("pauses a source keeping its name and domain", async () => {
    const user = userEvent.setup();
    render(<NewsSourceManager sources={[newsSource()]} />);
    const pause = within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Pause" });
    expect(pause).toHaveAccessibleDescription("Báo mẫu Tin nhanh");
    await user.click(pause);
    expect(setNewsSourceActive).toHaveBeenCalledWith(1, { name: "Báo mẫu Tin nhanh", domain: "example.com", active: false });
  });

  it("adds a source, active by default, and closes the form on success", async () => {
    const user = userEvent.setup();
    render(<NewsSourceManager sources={[]} />);
    expect(screen.getByText("No news sites yet")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Add news site" }));
    const form = screen.getByRole("form", { name: "Add news site" });
    expect(within(form).getByLabelText("Let the AI search this site")).toBeChecked();
    await user.type(within(form).getByLabelText("Name"), "Báo mẫu Pháp luật");
    await user.type(within(form).getByLabelText(/Domain/), "https://phap-luat.example.com/");
    await user.click(within(form).getByRole("button", { name: "Add news site" }));

    const [id, , fd] = vi.mocked(saveNewsSource).mock.calls[0];
    expect(id).toBeNull();
    expect((fd as FormData).get("domain")).toBe("https://phap-luat.example.com/");
    expect((fd as FormData).get("active")).toBe("on");
    await waitFor(() => expect(screen.queryByRole("form")).not.toBeInTheDocument());
  });

  it("keeps the form and shows the backend's message when the save is refused", async () => {
    vi.mocked(saveNewsSource).mockResolvedValueOnce({ error: "This domain is already in the list" });
    const user = userEvent.setup();
    render(<NewsSourceManager sources={[newsSource()]} />);

    await user.click(within(screen.getAllByRole("row")[1]).getByRole("button", { name: "Edit" }));
    const form = screen.getByRole("form", { name: "Edit news site Báo mẫu Tin nhanh" });
    await user.clear(within(form).getByLabelText(/Domain/));
    await user.type(within(form).getByLabelText(/Domain/), "dai-mau.vn");
    await user.click(within(form).getByRole("button", { name: "Save changes" }));

    expect(vi.mocked(saveNewsSource).mock.calls[0][0]).toBe(1);
    expect(await within(form).findByRole("alert")).toHaveTextContent("This domain is already in the list");
    expect(within(form).getByLabelText(/Domain/)).toHaveValue("dai-mau.vn");
  });
});
