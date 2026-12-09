import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useToastStore } from "@/components/ui/toast";
import { createPost, type ActionState } from "@/features/admin/actions";
import { channel } from "@/test/admin-fixtures";
import { router } from "@/test/navigation";
import { NewPostForm } from "./new-post-form";

vi.mock("@/features/admin/actions", () => ({ createPost: vi.fn(async (): Promise<ActionState> => ({ error: "Paste the original post's text" })) }));

const toasts = () => useToastStore.getState().toasts.map((t) => t.message);

describe("NewPostForm", () => {
  it("offers every channel and submits the post as a draft", async () => {
    const user = userEvent.setup();
    render(<NewPostForm channels={[channel(), channel({ id: "hong-bien", name: "Hóng biến Hà Nội" })]} />);
    expect(within(screen.getByLabelText("Channel")).getAllByRole("option").map((o) => o.textContent)).toEqual([
      "Choose a channel",
      "Review Sài Gòn",
      "Hóng biến Hà Nội",
    ]);

    await user.selectOptions(screen.getByLabelText("Channel"), "hong-bien");
    await user.type(screen.getByLabelText("Title"), "Quán ăn bị tố chặt chém");
    await user.click(screen.getByRole("checkbox", { name: "Ẩm thực" }));
    await user.click(screen.getByRole("button", { name: "Create draft" }));

    const fd = vi.mocked(createPost).mock.calls[0][1] as FormData;
    expect(fd.get("groupId")).toBe("hong-bien");
    expect(fd.get("summary")).toBe("Quán ăn bị tố chặt chém");
    expect(fd.getAll("categories")).toEqual(["am-thuc"]);
    expect(fd.has("severity")).toBe(false);
    // A refused post keeps what was typed
    expect(await screen.findByRole("alert")).toHaveTextContent("Paste the original post's text");
    expect(screen.getByLabelText("Title")).toHaveValue("Quán ăn bị tố chặt chém");
  });

  it("after creating the draft: a toast, then its review screen", async () => {
    vi.mocked(createPost).mockResolvedValueOnce({ doneAt: 1, href: "/admin/posts/m1" });
    const user = userEvent.setup();
    render(<NewPostForm channels={[channel()]} />);
    await user.click(screen.getByRole("button", { name: "Create draft" }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith("/admin/posts/m1"));
    expect(toasts()).toEqual(["Draft created"]);
  });
});
