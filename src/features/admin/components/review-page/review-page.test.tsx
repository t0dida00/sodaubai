import { render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AdminApiError, adminApi } from "@/server/admin-api";
import { draftPost } from "@/test/admin-fixtures";
import { ReviewPageContent } from "./review-page";

vi.mock("@/server/admin-session", () => ({ getEditor: vi.fn(async () => ({ token: "t", name: "Editor" })) }));
vi.mock("@/features/admin/actions", () => ({
  savePost: vi.fn(),
  changeState: vi.fn(),
  saveLinks: vi.fn(),
  addTopic: vi.fn(),
}));
vi.mock("@/server/admin-api", async (importActual) => {
  const actual = await importActual<typeof import("@/server/admin-api")>();
  return { ...actual, adminApi: { ...actual.adminApi, getPost: vi.fn(), listTopics: vi.fn() } };
});

const show = async (params = { id: "p1" }) =>
  render(await ReviewPageContent({ params: Promise.resolve(params) }));

describe("ReviewPageContent", () => {
  beforeEach(() => vi.clearAllMocks());

  it("shows the post with the topics editors added", async () => {
    vi.mocked(adminApi.getPost).mockResolvedValue(draftPost({ categories: ["hang-gia"] }));
    vi.mocked(adminApi.listTopics).mockResolvedValue([{ value: "hang-gia", label: "Hàng giả" }]);

    await show();

    expect(screen.getByRole("checkbox", { name: "Hàng giả" })).toBeChecked();
  });

  // The post is what the screen is for: a backend too old to list the added topics (404 on /admin/topics)
  // must not turn into "Post not found", which is what the post itself being gone looks like.
  it("still shows the post when the added topics cannot be loaded", async () => {
    vi.mocked(adminApi.getPost).mockResolvedValue(draftPost());
    vi.mocked(adminApi.listTopics).mockRejectedValue(new AdminApiError(404, "Not found"));

    await show();

    expect(screen.queryByText("Post not found")).not.toBeInTheDocument();
    // The built-in topics are still offered
    expect(screen.getByRole("checkbox", { name: "Lừa đảo" })).toBeInTheDocument();
  });

  it("says the post is gone when the post itself is not found", async () => {
    vi.mocked(adminApi.getPost).mockRejectedValue(new AdminApiError(404, "Not found"));
    vi.mocked(adminApi.listTopics).mockResolvedValue([]);

    await show();

    expect(screen.getByText("Post not found")).toBeInTheDocument();
  });
});
