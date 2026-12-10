import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { changeStates } from "@/features/admin/actions";
import { postList } from "@/test/admin-fixtures";
import { router } from "@/test/navigation";
import { PostListView } from "./post-list";

// The list module also exports the data-loading component, which needs the server-only session helpers
vi.mock("@/server/admin-session", () => ({ getEditor: vi.fn() }));
vi.mock("@/features/admin/actions", () => ({
  changeState: vi.fn(),
  changeStates: vi.fn(async (ids: string[]) => ({
    done: ids.length,
    doneAt: 1,
  })),
}));

describe("PostListView", () => {
  it("shows the state tabs with counts, the current one marked", () => {
    render(<PostListView data={postList()} state="draft" />);
    const tabs = within(
      screen.getByRole("navigation", { name: "Post state" }),
    );
    expect(tabs.getByRole("link", { name: /Pending review/ })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(tabs.getByRole("link", { name: /Pending review/ })).toHaveTextContent(
      "4",
    );
    expect(tabs.getByRole("link", { name: /Published/ })).toHaveAttribute(
      "href",
      "/admin/posts?state=published",
    );
  });

  it("shows posts as a numbered table: #, post (linking to the review screen), channel, time, source, origin", () => {
    render(<PostListView data={postList()} state="draft" />);
    const table = screen.getByRole("table", { name: "Posts" });
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((h) => h.textContent),
    ).toEqual([
      "",
      "#",
      "Relevance",
      "Post",
      "Location",
      "Participants",
      "Author",
      "Channel",
      "Posted",
      "Source",
      "Source type",
      "Actions",
    ]);
    const row = within(table).getAllByRole("row")[1];
    expect(
      within(row).getByRole("link", { name: /Khách tố spa mẫu K/ }),
    ).toHaveAttribute("href", "/admin/posts/d1");
    expect(within(row).getAllByRole("cell")[1]).toHaveTextContent("1");
    expect(row).toHaveTextContent("Review Sài Gòn");
    // "Source" opens the original post in a new tab; "Source type" says how the post got in
    const source = within(row).getByRole("link", {
      name: "Open the original post on Facebook",
    });
    expect(source).toHaveTextContent("Facebook");
    expect(source).toHaveAttribute(
      "href",
      "https://www.facebook.com/groups/reviewsaigon/posts/1001/",
    );
    expect(source).toHaveAttribute("target", "_blank");
    expect(source).toHaveAttribute("rel", "ugc nofollow noopener noreferrer");
    expect(within(row).getAllByRole("cell")[10]).toHaveTextContent("Automation");
    expect(within(row).getAllByRole("cell")[2]).toHaveTextContent("Unknown");
    expect(row).not.toHaveTextContent("%");
    expect(screen.queryByText("Cao")).not.toBeInTheDocument();
  });

  it("shows a dash as the source of a manual post without an address", () => {
    const list = postList();
    render(
      <PostListView
        data={{
          ...list,
          items: [{ ...list.items[0], url: "", origin: "manual" }],
        }}
        state="draft"
      />,
    );
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[9]).toHaveTextContent("—");
    expect(within(cells[9]).queryByRole("link")).not.toBeInTheDocument();
    expect(cells[10]).toHaveTextContent("Manual");
  });

  it.each([
    ["relevant", "Relevant"],
    ["irrelevant", "Irrelevant"],
    ["unknown", "Unknown"],
  ] as const)(
    "shows the classifier's verdict %s before the post",
    (relevance, label) => {
      const list = postList();
      render(
        <PostListView
          data={{ ...list, items: [{ ...list.items[0], relevance }] }}
          state="draft"
        />,
      );
      expect(
        within(screen.getAllByRole("row")[1]).getAllByRole("cell")[2],
      ).toHaveTextContent(label);
    },
  );

  describe("filters", () => {
    const CHANNELS = [
      { id: "review-sai-gon", name: "Review Sài Gòn" },
      { id: "hong-bien", name: "Hóng biến Hà Nội" },
    ];
    const bar = () => screen.getByRole("group", { name: "Filter posts" });
    const select = (name: string) =>
      within(bar()).getByRole("combobox", { name });

    it("opens the review queue on the Relevant posts, the other tabs on all of them", () => {
      const { unmount } = render(
        <PostListView data={postList()} state="draft" channels={CHANNELS} />,
      );
      expect(select("Relevance")).toHaveValue("relevant");
      expect(select("Channel")).toHaveValue("all");
      expect(select("Source type")).toHaveValue("all");
      expect(
        within(select("Channel"))
          .getAllByRole("option")
          .map((o) => o.textContent),
      ).toEqual(["All", "Review Sài Gòn", "Hóng biến Hà Nội"]);
      // The queue does show less than its tab, so the way to the whole of it is offered
      expect(
        within(bar()).getByRole("link", { name: "Show all" }),
      ).toHaveAttribute("href", "/admin/posts?relevance=all");
      unmount();

      render(
        <PostListView
          data={postList()}
          state="published"
          channels={CHANNELS}
        />,
      );
      expect(select("Relevance")).toHaveValue("all");
      expect(
        within(bar()).queryByRole("link", { name: "Show all" }),
      ).not.toBeInTheDocument();
    });

    it("writes a change to the URL, back on page 1, keeping the other filters", async () => {
      const user = userEvent.setup();
      render(
        <PostListView
          data={postList({ page: 2, pageSize: 20, total: 60 })}
          state="draft"
          filters={{ relevance: "relevant", group: "", origin: "manual" }}
          channels={CHANNELS}
        />,
      );
      await user.selectOptions(select("Channel"), "Hóng biến Hà Nội");
      expect(router.push).toHaveBeenLastCalledWith(
        "/admin/posts?group=hong-bien&origin=manual",
      );
      // "All" is not the queue's default, so it is written out
      await user.selectOptions(select("Relevance"), "All");
      expect(router.push).toHaveBeenLastCalledWith(
        "/admin/posts?relevance=all&origin=manual",
      );
      // Each change starts from the filters given, where the label is the queue's default and is left out
      await user.selectOptions(select("Source type"), "Automation");
      expect(router.push).toHaveBeenLastCalledWith("/admin/posts?origin=ai");
    });

    it("searches the title after a pause in typing, back on page 1 and keeping the other filters; clears it", async () => {
      const user = userEvent.setup();
      const { rerender } = render(
        <PostListView
          data={postList({ page: 2, pageSize: 20, total: 60 })}
          state="draft"
          filters={{ relevance: "relevant", group: "hong-bien", origin: "all" }}
          channels={CHANNELS}
        />,
      );
      const box = within(bar()).getByRole("searchbox", {
        name: "Search by title",
      });
      await user.type(box, "quán phở");
      expect(router.replace).not.toHaveBeenCalled();
      await vi.waitFor(() => expect(router.replace).toHaveBeenCalledTimes(1), {
        timeout: 2000,
      });
      expect(router.replace).toHaveBeenLastCalledWith(
        "/admin/posts?group=hong-bien&title=qu%C3%A1n+ph%E1%BB%9F",
      );

      // With a search the list is filtered; the box shows the search from the URL and can be cleared
      rerender(
        <PostListView
          data={postList()}
          state="draft"
          filters={{ relevance: "all", group: "", origin: "all", title: "phở" }}
          channels={CHANNELS}
        />,
      );
      expect(box).toHaveValue("phở");
      expect(
        within(bar()).getByRole("link", { name: "Show all" }),
      ).toBeInTheDocument();
      await user.click(
        within(bar()).getByRole("button", { name: "Clear search" }),
      );
      // The label stays on "All" from the URL, so clearing the search keeps it
      expect(router.replace).toHaveBeenLastCalledWith("/admin/posts?relevance=all");
    });

    it("points at drafts about to be rejected under labels the queue is not showing, and shows each draft's deadline", () => {
      const list = postList();
      const items = [
        { ...list.items[0], expiresAt: "2026-12-09T07:49:00+07:00" },
      ];
      const { unmount } = render(
        <PostListView
          data={{
            ...list,
            items,
            expiringDrafts: { relevant: 1, irrelevant: 0, unknown: 3 },
          }}
          state="draft"
          filters={{ relevance: "relevant", group: "", origin: "all" }}
        />,
      );
      const note = screen.getByRole("status");
      expect(note).toHaveTextContent(
        "3 Unknown posts will be rejected automatically within the next 4 hours.",
      );
      expect(note).not.toHaveTextContent("Relevant"); // the label on screen
      expect(within(note).getByRole("link", { name: "See" })).toHaveAttribute(
        "href",
        "/admin/posts?relevance=unknown",
      );
      expect(
        within(screen.getAllByRole("row")[1]).getByText(/Auto-rejected at/),
      ).toHaveTextContent("Auto-rejected at 07:49 · 09/12/2026");
      unmount();

      // Showing every label: nothing is hidden, so no note
      render(
        <PostListView
          data={{
            ...list,
            expiringDrafts: { relevant: 1, irrelevant: 0, unknown: 3 },
          }}
          state="draft"
          filters={{ relevance: "all", group: "", origin: "all" }}
        />,
      );
      expect(screen.queryByRole("status")).not.toBeInTheDocument();
    });

    it("keeps the filters in the pages; tabs keep channel and origin but go back to their own label default", () => {
      render(
        <PostListView
          data={postList({ page: 1, pageSize: 20, total: 60 })}
          state="draft"
          filters={{ relevance: "unknown", group: "hong-bien", origin: "all" }}
          channels={CHANNELS}
        />,
      );
      const tabs = screen.getByRole("navigation", { name: "Post state" });
      expect(
        within(tabs).getByRole("link", { name: /Pending review/ }),
      ).toHaveAttribute(
        "href",
        "/admin/posts?relevance=unknown&group=hong-bien",
      );
      expect(
        within(tabs).getByRole("link", { name: /Published/ }),
      ).toHaveAttribute("href", "/admin/posts?state=published&group=hong-bien");
      expect(screen.getByRole("link", { name: "Page 2" })).toHaveAttribute(
        "href",
        "/admin/posts?relevance=unknown&group=hong-bien&page=2",
      );
    });

    it("says nothing matches the filters, with a way to the whole tab", () => {
      render(
        <PostListView
          data={postList({ items: [], total: 0 })}
          state="draft"
          filters={{ relevance: "relevant", group: "", origin: "all" }}
          channels={CHANNELS}
        />,
      );
      expect(
        screen.getByText("No posts match the filters"),
      ).toBeInTheDocument();
      // "Show all" drops every filter, the queue's own Relevant default included
      expect(
        screen.getAllByRole("link", { name: "Show all" })[1],
      ).toHaveAttribute("href", "/admin/posts?relevance=all");
    });

    it("still shows a channel chosen in the URL when the channel list does not have it", () => {
      render(
        <PostListView
          data={postList()}
          state="draft"
          filters={{ relevance: "all", group: "da-xoa", origin: "all" }}
        />,
      );
      expect(select("Channel")).toHaveValue("da-xoa");
    });
  });

  describe("bulk actions", () => {
    // In braces: a function returned from beforeEach would be called as its cleanup
    beforeEach(() => {
      vi.mocked(changeStates).mockClear();
    });
    const three = () => {
      const [first] = postList().items;
      return postList({
        items: [
          first,
          { ...first, id: "d2", summary: "Bài hai" },
          { ...first, id: "d3", summary: "Bài ba" },
        ],
        total: 3,
      });
    };
    const bar = () => screen.getByRole("group", { name: "Bulk actions" });
    const boxes = () => screen.getAllByRole("checkbox", { name: "Select post" });
    const all = () =>
      screen.getByRole("checkbox", {
        name: "Select every post on this page",
      }) as HTMLInputElement;
    const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

    it("offers nothing until posts are chosen; the header box chooses the whole page", async () => {
      const user = userEvent.setup();
      render(<PostListView data={three()} state="draft" />);
      expect(bar()).toHaveTextContent("Select posts to act on them together");
      expect(within(bar()).queryByRole("button")).not.toBeInTheDocument();
      expect(boxes()[1]).toHaveAccessibleDescription("Bài hai");

      await user.click(boxes()[0]);
      expect(bar()).toHaveTextContent("1 selected");
      expect(all().indeterminate).toBe(true);
      expect(
        within(bar())
          .getAllByRole("button")
          .map((b) => b.textContent),
      ).toEqual(["Reject (1)", "Publish (1)", "Clear selection"]);

      await user.click(all());
      expect(bar()).toHaveTextContent("3 selected");
      expect(all()).toBeChecked();
      expect(all().indeterminate).toBe(false);

      await user.click(within(bar()).getByRole("button", { name: "Clear selection" }));
      expect(boxes().every((b) => !(b as HTMLInputElement).checked)).toBe(true);
      expect(bar()).toHaveTextContent("Select posts to act on them together");
    });

    it("rejects the chosen posts at once, with a toast saying how many", async () => {
      const user = userEvent.setup();
      render(<PostListView data={three()} state="draft" />);
      await user.click(boxes()[0]);
      await user.click(boxes()[2]);
      await user.click(
        within(bar()).getByRole("button", { name: "Reject (2)" }),
      );
      expect(changeStates).toHaveBeenCalledWith(
        ["d1", "d3"],
        "draft",
        "rejected",
      );
      expect(toasts()).toEqual(["Post rejected: 2 posts"]);
      expect(bar()).toHaveTextContent("Select posts to act on them together");
    });

    it("takes the chosen posts down with one reason for all of them", async () => {
      const user = userEvent.setup();
      const data = three();
      render(<PostListView data={{ ...data, items: data.items.map((p) => ({ ...p, state: "published" as const })) }} state="published" />);
      await user.click(all());
      await user.click(within(bar()).getByRole("button", { name: "Deny (3)" }));
      const confirm = within(bar()).getByRole("button", { name: "Confirm denying 3 posts" });
      expect(confirm).toBeDisabled();
      await user.selectOptions(within(bar()).getByLabelText("Reason for denying"), "Trùng với bài khác");
      await user.click(confirm);
      expect(changeStates).toHaveBeenCalledWith(["d1", "d2", "d3"], "published", "removed", { reason: "duplicate", note: "" });
    });

    it("asks for a second click before publishing the chosen posts", async () => {
      const user = userEvent.setup();
      render(<PostListView data={three()} state="draft" />);
      await user.click(all());
      await user.click(
        within(bar()).getByRole("button", { name: "Publish (3)" }),
      );
      expect(changeStates).not.toHaveBeenCalled();
      await user.click(within(bar()).getByRole("button", { name: "Cancel" }));
      expect(changeStates).not.toHaveBeenCalled();

      await user.click(
        within(bar()).getByRole("button", { name: "Publish (3)" }),
      );
      await user.click(
        within(bar()).getByRole("button", { name: "Confirm publishing 3 posts" }),
      );
      expect(changeStates).toHaveBeenCalledWith(
        ["d1", "d2", "d3"],
        "draft",
        "published",
      );
      expect(toasts()).toEqual(["Post published: 3 posts"]);
    });

    it("offers each tab's own changes", async () => {
      const user = userEvent.setup();
      const { unmount } = render(
        <PostListView data={three()} state="published" />,
      );
      await user.click(all());
      expect(
        within(bar())
          .getAllByRole("button")
          .map((b) => b.textContent),
      ).toEqual(["Deny (3)", "Clear selection"]);
      await user.click(
        within(bar()).getByRole("button", { name: "Deny (3)" }),
      );
      expect(
        within(bar()).getByRole("button", { name: "Confirm denying 3 posts" }),
      ).toBeInTheDocument();
      unmount();

      render(<PostListView data={three()} state="rejected" />);
      await user.click(all());
      expect(
        within(bar())
          .getAllByRole("button")
          .map((b) => b.textContent),
      ).toEqual(["Back to review (3)", "Clear selection"]);
    });

    it("says how many went through and why the others did not, keeping the selection", async () => {
      const user = userEvent.setup();
      vi.mocked(changeStates).mockResolvedValueOnce({
        done: 2,
        error: "1 post could not be changed: Cannot move the post",
      });
      render(<PostListView data={three()} state="draft" />);
      await user.click(all());
      await user.click(
        within(bar()).getByRole("button", { name: "Reject (3)" }),
      );
      expect(toasts()).toEqual(["Post rejected: 2 posts"]);
      expect(within(bar()).getByRole("alert")).toHaveTextContent(
        "1 post could not be changed: Cannot move the post",
      );
      expect(bar()).toHaveTextContent("3 selected");
    });

    it("forgets chosen posts that are no longer on the page", async () => {
      const user = userEvent.setup();
      const data = three();
      const { rerender } = render(<PostListView data={data} state="draft" />);
      await user.click(all());
      rerender(
        <PostListView
          data={{ ...data, items: data.items.slice(2) }}
          state="draft"
        />,
      );
      expect(bar()).toHaveTextContent("1 selected");
    });
  });

  it("shows the place and the participants in their own columns, and how many duplicates were set aside", () => {
    const list = postList();
    const item = {
      ...list.items[0],
      participants: ["Spa mẫu K", "Nguyễn Văn A"],
      duplicates: 2,
    };
    render(<PostListView data={{ ...list, items: [item] }} state="draft" />);
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[4]).toHaveTextContent("Quận 3, TP.HCM");
    expect(cells[5]).toHaveTextContent("Spa mẫu K, Nguyễn Văn A");
    // Each has its own column, so the title cell does not repeat them
    expect(cells[3]).not.toHaveTextContent("Quận 3");
    expect(cells[3]).toHaveTextContent("+2 duplicates");
  });

  it("does not repeat the participants under the title when the subject was taken over from them", () => {
    const list = postList();
    const participants = ["Nguyễn Văn Diễn", "Chu Thị Thu"];
    const same = {
      ...list.items[0],
      participants,
      subject: { name: participants.join(", "), kind: "" },
    };
    const { unmount } = render(
      <PostListView data={{ ...list, items: [same] }} state="draft" />,
    );
    let cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[3]).not.toHaveTextContent("Nguyễn Văn Diễn");
    expect(cells[5]).toHaveTextContent("Nguyễn Văn Diễn, Chu Thị Thu");
    unmount();

    // A subject of its own still shows under the title
    render(
      <PostListView
        data={{ ...list, items: [{ ...list.items[0], participants }] }}
        state="draft"
      />,
    );
    cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[3]).toHaveTextContent("Spa mẫu K");
  });

  it("names the post's author in its own column, a dash when the crawler read none", () => {
    const list = postList();
    const { unmount } = render(
      <PostListView
        data={{
          ...list,
          items: [{ ...list.items[0], author: "Không Sợ Chó" }],
        }}
        state="draft"
      />,
    );
    expect(
      screen.getByRole("columnheader", { name: "Author" }),
    ).toBeInTheDocument();
    expect(
      within(screen.getAllByRole("row")[1]).getAllByRole("cell")[6],
    ).toHaveTextContent("Không Sợ Chó");
    unmount();
    render(
      <PostListView
        data={{ ...list, items: [{ ...list.items[0], author: "" }] }}
        state="draft"
      />,
    );
    expect(
      within(screen.getAllByRole("row")[1]).getAllByRole("cell")[6],
    ).toHaveTextContent("—");
  });

  it("shows a dash for a place or participants the post does not give", () => {
    const list = postList();
    render(
      <PostListView
        data={{ ...list, items: [{ ...list.items[0], location: "" }] }}
        state="published"
      />,
    );
    const cells = within(screen.getAllByRole("row")[1]).getAllByRole("cell");
    expect(cells[4]).toHaveTextContent("—");
    expect(cells[5]).toHaveTextContent("—");
    expect(cells[3]).not.toHaveTextContent("duplicates");
  });

  it("shows why each post was taken down in a “Reason” column of the Taken down tab", () => {
    const list = postList();
    const item = { ...list.items[0], state: "removed" as const, removal: { reason: "request" as const, note: "email ngày 8/12" } };
    const { unmount } = render(<PostListView data={{ ...list, items: [item] }} state="removed" />);
    expect(screen.getByRole("columnheader", { name: "Reason" })).toBeInTheDocument();
    expect(screen.getAllByRole("row")[1]).toHaveTextContent("Theo yêu cầu của người được nêu tên — email ngày 8/12");
    unmount();
    render(<PostListView data={list} state="draft" />);
    expect(screen.queryByRole("columnheader", { name: "Reason" })).not.toBeInTheDocument();
  });

  it("continues the numbering on later pages", () => {
    render(
      <PostListView
        data={postList({ page: 3, pageSize: 20, total: 60 })}
        state="draft"
      />,
    );
    expect(
      within(screen.getAllByRole("row")[1]).getAllByRole("cell")[1],
    ).toHaveTextContent("41");
  });

  it("offers the state changes allowed from each tab in the action column", () => {
    const { rerender } = render(
      <PostListView data={postList()} state="draft" />,
    );
    const actions = () =>
      within(screen.getAllByRole("row")[1])
        .getAllByRole("button")
        .map((b) => b.textContent);
    expect(actions()).toEqual(["Reject", "Publish"]);
    const published = postList({
      items: postList().items.map((p) => ({
        ...p,
        state: "published" as const,
      })),
    });
    rerender(<PostListView data={published} state="published" />);
    expect(actions()).toEqual(["Deny"]);
  });

  it("shows an empty state for an empty tab", () => {
    const all = { relevance: "all", group: "", origin: "all" } as const;
    render(
      <PostListView
        data={postList({ items: [], total: 0 })}
        state="draft"
        filters={all}
      />,
    );
    expect(screen.getByText("No posts left to review")).toBeInTheDocument();
  });

  it("paginates within the current tab", () => {
    render(
      <PostListView
        data={postList({ total: 45, page: 2 })}
        state="published"
      />,
    );
    expect(screen.getByRole("link", { name: /Next page/ })).toHaveAttribute(
      "href",
      "/admin/posts?state=published&page=3",
    );
  });
});
