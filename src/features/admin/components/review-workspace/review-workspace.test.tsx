import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { changeState, savePost } from "@/features/admin/actions";
import { draftPost } from "@/test/admin-fixtures";
import { ReviewWorkspace } from "./review-workspace";

vi.mock("@/features/admin/actions", () => ({
  changeState: vi.fn(async () => ({ doneAt: 1 })),
  savePost: vi.fn(async () => ({ doneAt: 1 })),
}));

const bar = () => screen.getByText(/Not public|unsaved changes|Publish this post/).closest("div.sticky") as HTMLElement;

describe("ReviewWorkspace", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the post exactly as crawled, with its media, and no text to edit", () => {
    render(<ReviewWorkspace post={draftPost()} aside={null} />);
    const section = screen.getByRole("heading", { name: "Post" }).closest("section") as HTMLElement;
    expect(within(section).getByText(draftPost().content)).toBeInTheDocument();
    // every media item, whatever its old blur state, right under the text
    expect(within(within(section).getByRole("list", { name: "Images and videos of the post" })).getAllByRole("button")).toHaveLength(2);
    expect(screen.queryByLabelText(/Bản sẽ đăng/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Bản gốc|làm mờ|Ảnh, video/)).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(draftPost().summary);
  });

  it("goes back to the review queue, whatever state the post is in now", () => {
    const { unmount } = render(<ReviewWorkspace post={draftPost()} aside={null} />);
    expect(screen.getByRole("link", { name: /Pending review/ })).toHaveAttribute("href", "/admin/posts");
    unmount();
    // A post just published still points at the queue: that is where the next post to read is
    render(<ReviewWorkspace post={draftPost({ state: "published" })} aside={null} />);
    const back = screen.getByRole("link", { name: /Pending review/ });
    expect(back).toHaveAttribute("href", "/admin/posts");
    expect(screen.queryByRole("link", { name: /^Published/ })).not.toBeInTheDocument();
  });

  it("shows the participants the analysis found, read-only, or says there are none yet", () => {
    const { unmount } = render(<ReviewWorkspace post={draftPost({ participants: ["Spa mẫu K", "Nguyễn Văn A"] })} aside={null} />);
    const block = screen.getByText("Parties involved").closest("div") as HTMLElement;
    expect(block).toHaveTextContent("Spa mẫu K, Nguyễn Văn A");
    expect(within(block).queryByRole("textbox")).not.toBeInTheDocument();
    unmount();
    render(<ReviewWorkspace post={draftPost()} aside={null} />);
    const empty = screen.getByText("Parties involved").closest("div") as HTMLElement;
    expect(empty).toHaveTextContent("None");
    expect(within(empty).queryByRole("button", { name: "Accept" })).not.toBeInTheDocument();
  });

  it("copies the participants into the subject with Accept, as an unsaved edit that is saved with the form", async () => {
    const user = userEvent.setup();
    render(
      <ReviewWorkspace post={draftPost({ subject: null, participants: ["Spa mẫu K", "Nguyễn Văn A"] })} aside={null} />,
    );
    expect(screen.getByLabelText("Subject name")).toHaveValue("");

    await user.click(screen.getByRole("button", { name: "Accept" }));
    expect(screen.getByLabelText("Subject name")).toHaveValue("Spa mẫu K, Nguyễn Văn A");
    // The kind is the editor's to type, so it gets the cursor; nothing was sent yet
    expect(screen.getByLabelText("Subject kind")).toHaveFocus();
    expect(savePost).not.toHaveBeenCalled();
    expect(bar()).toHaveTextContent("unsaved changes");

    await user.keyboard("Spa");
    await user.click(within(bar()).getByRole("button", { name: /Save/ }));
    await waitFor(() => expect(savePost).toHaveBeenCalled());
    const fd = vi.mocked(savePost).mock.calls[0].at(-1) as FormData;
    expect(fd.get("subjectName")).toBe("Spa mẫu K, Nguyễn Văn A");
    expect(fd.get("subjectKind")).toBe("Spa");
  });

  it("names the author above the post's text, or says it is not known", () => {
    const { unmount } = render(<ReviewWorkspace post={draftPost({ author: "Không Sợ Chó" })} aside={null} />);
    const section = () => screen.getByRole("heading", { name: "Post" }).closest("section") as HTMLElement;
    expect(within(section()).getByText("Không Sợ Chó")).toBeInTheDocument();
    expect(section()).toHaveTextContent("Author: Không Sợ Chó");
    unmount();
    render(<ReviewWorkspace post={draftPost()} aside={null} />);
    expect(section()).toHaveTextContent("Author: Unknown");
  });

  it("asks for confirmation before publishing, saying the post goes out as crawled", async () => {
    const user = userEvent.setup();
    render(<ReviewWorkspace post={draftPost()} aside={null} />);

    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(changeState).not.toHaveBeenCalled();
    expect(bar()).toHaveTextContent("word for word with its original images and videos");
    expect(bar()).not.toHaveTextContent("làm mờ");

    await user.click(screen.getByRole("button", { name: "Confirm publish" }));
    expect(changeState).toHaveBeenCalledWith("d1", "draft", "published");
  });

  it("has no separate tag field: the topics are the tags", () => {
    render(<ReviewWorkspace post={draftPost()} aside={null} />);
    expect(screen.queryByLabelText(/^Tag/)).not.toBeInTheDocument();
    expect(screen.getByRole("group", { name: /Topic/ })).toHaveTextContent("also the post's tags, e.g. #Lừa đảo");
  });

  it("rejects without confirmation and shows the backend's error", async () => {
    vi.mocked(changeState).mockResolvedValueOnce({ error: "Cannot move the post" });
    const user = userEvent.setup();
    render(<ReviewWorkspace post={draftPost()} aside={null} />);

    await user.click(screen.getByRole("button", { name: "Reject" }));
    expect(changeState).toHaveBeenCalledWith("d1", "draft", "rejected");
    expect(await screen.findByRole("alert")).toHaveTextContent("Cannot move the post");
  });

  it("only offers save/discard while there are unsaved edits", async () => {
    const user = userEvent.setup();
    render(<ReviewWorkspace post={draftPost()} aside={null} />);

    await user.type(screen.getByLabelText("Location"), ", gần chợ");
    expect(bar()).toHaveTextContent("You have unsaved changes");
    expect(within(bar()).queryByRole("button", { name: "Publish" })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(screen.getByLabelText("Location")).toHaveValue("Quận 3, TP.HCM");
    expect(within(bar()).getByRole("button", { name: "Publish" })).toBeInTheDocument();
  });

  it("saves the form and keeps the edits when the backend refuses them", async () => {
    vi.mocked(savePost).mockResolvedValueOnce({ error: "The title cannot be empty" });
    const user = userEvent.setup();
    render(<ReviewWorkspace post={draftPost()} aside={null} />);

    await user.clear(screen.getByLabelText(/Title/));
    await user.click(screen.getByRole("button", { name: "Save changes" }));

    await waitFor(() => expect(savePost).toHaveBeenCalledTimes(1));
    const [id, , fd] = vi.mocked(savePost).mock.calls[0] as unknown as [string, unknown, FormData];
    expect(id).toBe("d1");
    expect(fd.get("summary")).toBe("");
    expect(fd.getAll("categories")).toEqual(["my-pham"]);
    expect(await screen.findByRole("alert")).toHaveTextContent("The title cannot be empty");
    expect(screen.getByLabelText(/Title/)).toHaveValue("");
  });

  it("a published post links to its public page and can be taken down", async () => {
    const user = userEvent.setup();
    render(
      <ReviewWorkspace
        post={draftPost({ state: "published", publishedAt: "2026-12-06T22:00:00+07:00", allowedStates: ["removed"] })}
        aside={null}
      />,
    );
    expect(screen.getByRole("link", { name: /View public page/ })).toHaveAttribute("href", "/posts/d1");
    await user.click(screen.getByRole("button", { name: "Deny" }));
    // A reason is needed first
    expect(screen.getByRole("button", { name: "Confirm deny" })).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Reason for denying"), "Thông tin sai sự thật");
    await user.type(screen.getByLabelText("Reason note"), "Báo đã đính chính");
    await user.click(screen.getByRole("button", { name: "Confirm deny" }));
    expect(changeState).toHaveBeenCalledWith("d1", "published", "removed", { reason: "false", note: "Báo đã đính chính" });
  });
});
