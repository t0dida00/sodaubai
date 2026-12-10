import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { addTopic } from "@/features/admin/actions";
import { CATEGORY_LIST } from "@/lib/categories";
import { TopicPicker } from "./topic-picker";

vi.mock("@/features/admin/actions", () => ({
  addTopic: vi.fn(async () => ({ topic: { value: "hang-gia", label: "Hàng giả" }, doneAt: 1 })),
}));

const chip = (label: string) => screen.getByRole("checkbox", { name: label });

describe("TopicPicker", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists the built-in topics and the ones editors added, ticking the post's own", () => {
    render(<TopicPicker selected={["lua-dao", "hang-gia"]} custom={[{ value: "hang-gia", label: "Hàng giả" }]} />);
    expect(screen.getAllByRole("checkbox")).toHaveLength(CATEGORY_LIST.length + 1);
    expect(chip("Lừa đảo")).toBeChecked();
    expect(chip("Hàng giả")).toBeChecked();
    expect(chip("Ẩu đả")).not.toBeChecked();
  });

  it("adds a topic typed in the box and ticks it straight away", async () => {
    const user = userEvent.setup();
    render(<TopicPicker selected={[]} />);
    expect(screen.queryByRole("checkbox", { name: "Hàng giả" })).not.toBeInTheDocument();

    await user.type(screen.getByRole("textbox", { name: "New topic" }), "Hàng giả");
    await user.click(screen.getByRole("button", { name: "Add topic" }));

    expect(addTopic).toHaveBeenCalledWith("Hàng giả");
    await waitFor(() => expect(chip("Hàng giả")).toBeChecked());
    // The box is empty again, ready for another one
    expect(screen.getByRole("textbox", { name: "New topic" })).toHaveValue("");
  });

  it("ticks the topic a name already in use gives back, without listing it twice", async () => {
    const user = userEvent.setup();
    vi.mocked(addTopic).mockResolvedValueOnce({ topic: { value: "lua-dao", label: "Lừa đảo" }, doneAt: 1 });
    render(<TopicPicker selected={[]} />);

    await user.type(screen.getByRole("textbox", { name: "New topic" }), "lừa đảo");
    await user.click(screen.getByRole("button", { name: "Add topic" }));

    await waitFor(() => expect(chip("Lừa đảo")).toBeChecked());
    expect(screen.getAllByRole("checkbox")).toHaveLength(CATEGORY_LIST.length);
  });

  it("shows the backend's message when the topic is refused, and keeps what was typed", async () => {
    const user = userEvent.setup();
    vi.mocked(addTopic).mockResolvedValueOnce({ error: "A topic's name can have at most 40 characters" });
    render(<TopicPicker selected={[]} />);

    await user.type(screen.getByRole("textbox", { name: "New topic" }), "x".repeat(50));
    await user.click(screen.getByRole("button", { name: "Add topic" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("at most 40 characters");
    expect(screen.getByRole("textbox", { name: "New topic" })).toHaveValue("x".repeat(50));
  });

  it("adds on Enter without submitting the post's form", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((e: React.FormEvent) => e.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <TopicPicker selected={[]} />
      </form>,
    );

    await user.type(screen.getByRole("textbox", { name: "New topic" }), "Hàng giả{Enter}");

    expect(addTopic).toHaveBeenCalledWith("Hàng giả");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("does nothing while the box is empty", async () => {
    const user = userEvent.setup();
    render(<TopicPicker selected={[]} />);
    expect(screen.getByRole("button", { name: "Add topic" })).toBeDisabled();
    await user.type(screen.getByRole("textbox", { name: "New topic" }), "   {Enter}");
    expect(addTopic).not.toHaveBeenCalled();
  });
});
