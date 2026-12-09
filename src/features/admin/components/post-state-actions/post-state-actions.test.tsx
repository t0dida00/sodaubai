import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { changeState } from "@/features/admin/actions";
import { PostStateActions } from "./post-state-actions";

vi.mock("@/features/admin/actions", () => ({
  changeState: vi.fn(async () => ({ doneAt: 1 })),
}));

const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

describe("PostStateActions", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects a draft in one click", async () => {
    const user = userEvent.setup();
    render(<PostStateActions id="d1" state="draft" />);
    await user.click(screen.getByRole("button", { name: "Reject" }));
    expect(changeState).toHaveBeenCalledWith("d1", "draft", "rejected");
    await waitFor(() => expect(toasts()).toEqual(["Post rejected"]));
  });

  it("asks for a second click before publishing, and can be cancelled", async () => {
    const user = userEvent.setup();
    render(<PostStateActions id="d1" state="draft" />);
    await user.click(screen.getByRole("button", { name: "Publish" }));
    expect(changeState).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await user.click(screen.getByRole("button", { name: "Publish" }));
    await user.click(screen.getByRole("button", { name: "Confirm publish" }));
    expect(changeState).toHaveBeenCalledWith("d1", "draft", "published");
    await waitFor(() => expect(toasts()).toEqual(["Post published"]));
  });

  it("re-publishes a removed post after confirmation and shows the backend's refusal", async () => {
    vi.mocked(changeState).mockResolvedValueOnce({
      error: "Cannot move the post to this state",
    });
    const user = userEvent.setup();
    render(<PostStateActions id="p1" state="removed" />);
    await user.click(screen.getByRole("button", { name: "Republish" }));
    await user.click(screen.getByRole("button", { name: "Confirm publish" }));
    expect(changeState).toHaveBeenCalledWith("p1", "removed", "published");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Cannot move the post to this state",
    );
    // a refused action shows no toast
    expect(toasts()).toEqual([]);
  });

  it("only offers moving a rejected post back to the queue", () => {
    render(<PostStateActions id="r1" state="rejected" />);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual([
      "Back to review",
    ]);
  });

  it("takes a post down only with a reason; “Other” needs a note", async () => {
    const user = userEvent.setup();
    render(<PostStateActions id="p1" state="published" />);
    await user.click(screen.getByRole("button", { name: "Deny" }));
    const confirm = screen.getByRole("button", { name: "Confirm deny" });
    expect(confirm).toBeDisabled();
    await user.selectOptions(screen.getByLabelText("Reason for denying"), "Khác");
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText("Reason note"), "Chủ bài xin gỡ");
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(changeState).toHaveBeenCalledWith("p1", "published", "removed", { reason: "other", note: "Chủ bài xin gỡ" });
  });
});
