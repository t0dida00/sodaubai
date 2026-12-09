import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { decidePostRequests } from "@/features/admin/actions";
import type { PostRequest, PostRequestList } from "@/types/admin";
import { RequestListView, isWebAddress, mailto, requestsHref } from "./request-list";

vi.mock("@/features/admin/actions", () => ({ decidePostRequests: vi.fn() }));

const request = (id: number, over: Partial<PostRequest> = {}): PostRequest => ({
  id,
  url: `https://www.facebook.com/groups/a/posts/${id}`,
  note: "",
  name: "",
  email: "",
  status: "open",
  createdAt: "2026-12-09T09:00:00+07:00",
  handledAt: null,
  handledBy: "",
  expiresAt: over.status && over.status !== "open" ? null : "2026-12-10T09:00:00+07:00",
  ...over,
});
const list = (items: PostRequest[], over: Partial<PostRequestList> = {}): PostRequestList => ({
  items,
  total: items.length,
  page: 1,
  pageSize: 20,
  counts: { open: items.length, done: 4, dismissed: 1 },
  ...over,
});

describe("RequestListView", () => {
  beforeEach(() => vi.mocked(decidePostRequests).mockReset());

  it("lists the suggestions with link, source, note, sender and date, tabs by status, and Check / Dismiss per row", async () => {
    const user = userEvent.setup();
    vi.mocked(decidePostRequests).mockResolvedValue({ done: 1, doneAt: 1 });
    render(
      <RequestListView
        data={list([request(1, { note: "Shop lừa cọc", name: "An", email: "an@example.com" }), request(2, { url: "https://www.instagram.com/p/abc/" })])}
        status="open"
      />,
    );
    const tabs = screen.getByRole("navigation", { name: "Request status" });
    expect(within(tabs).getAllByRole("link").map((a) => a.textContent)).toEqual(["Open2", "Done4", "Dismissed1"]);
    expect(within(tabs).getByRole("link", { name: /Done/ })).toHaveAttribute("href", "/admin/requests?status=done");
    expect(screen.getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["", "#", "Link", "Source", "Note", "From", "Date", "Actions"]);
    const [first, second] = screen.getAllByRole("row").slice(1);
    const link = within(first).getByRole("link", { name: /posts\/1/ });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link.querySelector(".truncate")).not.toBeNull();
    expect(within(first).getAllByRole("cell")[3]).toHaveTextContent(/^Facebook$/);
    expect(first).toHaveTextContent("Shop lừa cọc");
    expect(within(first).getByRole("link", { name: "an@example.com" })).toHaveAttribute("href", "mailto:an@example.com");
    expect(within(second).getAllByRole("cell")[3]).toHaveTextContent(/^Instagram$/);
    expect(second).toHaveTextContent("Anonymous");
    // Icons only: the name comes from the label, which is also the tooltip
    expect(within(first).getAllByRole("button").map((b) => b.getAttribute("aria-label"))).toEqual(["Check", "Dismiss"]);
    expect(within(first).getByRole("button", { name: "Dismiss" })).toHaveAttribute("title", "Dismiss");
    // An open request says when the system will dismiss it
    expect(first).toHaveTextContent("Auto-dismissed at 09:00 · 10/12/2026");
    expect(screen.getByText(/dismissed automatically 24 hours after it was sent/)).toBeInTheDocument();

    // Check is not built yet: it says so and changes nothing
    await user.click(within(first).getByRole("button", { name: "Check" }));
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Check is not available yet");
    expect(decidePostRequests).not.toHaveBeenCalled();
    await user.click(within(first).getByRole("button", { name: "Dismiss" }));
    expect(decidePostRequests).toHaveBeenCalledWith([1], "dismissed");
  });

  it("acts on the chosen requests together, confirms with a toast and clears the choice", async () => {
    const user = userEvent.setup();
    vi.mocked(decidePostRequests).mockResolvedValue({ done: 2, doneAt: 1 });
    render(<RequestListView data={list([request(1), request(2), request(3)])} status="open" />);
    const bar = screen.getByRole("group", { name: "Bulk actions" });
    expect(bar).toHaveTextContent("Select requests to act on them together");

    await user.click(screen.getByRole("checkbox", { name: "Select every request on this page" }));
    expect(bar).toHaveTextContent("3 selected");
    await user.click(screen.getAllByRole("checkbox", { name: "Select request" })[2]);
    expect(bar).toHaveTextContent("2 selected");
    await user.click(within(bar).getByRole("button", { name: "Dismiss (2)" }));
    expect(decidePostRequests).toHaveBeenCalledWith([1, 2], "dismissed");
    expect(useToastStore.getState().toasts.at(-1)?.message).toBe("Dismissed: 2 requests");
    expect(bar).toHaveTextContent("Select requests to act on them together");
  });

  it("keeps the choice and shows the reason when the change fails; a row can be changed on its own", async () => {
    const user = userEvent.setup();
    vi.mocked(decidePostRequests).mockResolvedValueOnce({ error: "Request not found" }).mockResolvedValueOnce({ done: 1, doneAt: 1 });
    render(<RequestListView data={list([request(1, { status: "done", handledAt: "2026-12-09T10:00:00+07:00", handledBy: "Khoa" })], { counts: { open: 0, done: 1, dismissed: 0 } })} status="done" />);
    const row = screen.getAllByRole("row")[1];
    expect(row).toHaveTextContent("Done");
    expect(row).toHaveTextContent("Khoa");
    expect(within(row).queryByRole("button", { name: "Check" })).not.toBeInTheDocument();
    expect(screen.getByText(/deleted after 90 days/)).toBeInTheDocument();

    await user.click(within(row).getByRole("checkbox"));
    const bar = screen.getByRole("group", { name: "Bulk actions" });
    await user.click(within(bar).getByRole("button", { name: "Reopen (1)" }));
    expect(within(bar).getByRole("alert")).toHaveTextContent("Request not found");
    expect(bar).toHaveTextContent("1 selected");

    await user.click(within(row).getByRole("button", { name: "Reopen" }));
    expect(decidePostRequests).toHaveBeenLastCalledWith([1], "open");
  });

  it("names the system as who dismissed a request nobody handled", () => {
    render(
      <RequestListView
        data={list([request(4, { status: "dismissed", handledAt: "2026-12-10T09:00:00+07:00", handledBy: "" })], { counts: { open: 0, done: 0, dismissed: 1 } })}
        status="dismissed"
      />,
    );
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Dismissed 09:00 · 10/12/2026 · System");
  });

  it("says when a tab is empty, and builds tab and page addresses", () => {
    render(<RequestListView data={list([], { counts: { open: 0, done: 0, dismissed: 0 } })} status="open" />);
    expect(screen.getByText("No open requests")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: "Bulk actions" })).not.toBeInTheDocument();
    expect(requestsHref("open")).toBe("/admin/requests");
    expect(requestsHref("dismissed", 3)).toBe("/admin/requests?status=dismissed&page=3");
  });
});

describe("isWebAddress", () => {
  it("only takes http and https addresses as links", () => {
    expect(isWebAddress("https://www.facebook.com/groups/a/posts/1")).toBe(true);
    expect(isWebAddress("http://example.com")).toBe(true);
    for (const url of ["javascript:alert(1)", "JAVASCRIPT:alert(1)", "data:text/html,<script>alert(1)</script>", "vbscript:x", "//evil.example", "không phải link"]) {
      expect(isWebAddress(url)).toBe(false);
    }
  });
});

describe("mailto", () => {
  it("links to exactly the address, which cannot add a cc or a body", () => {
    expect(mailto("an@example.com")).toBe("mailto:an@example.com");
    expect(mailto("a?cc=x@evil.example")).toBe("mailto:a%3Fcc%3Dx@evil.example");
  });
});
