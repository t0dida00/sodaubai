import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { dashboard } from "@/test/admin-fixtures";
import { DashboardView } from "./dashboard";

// ECharts needs a real layout engine; the chart is replaced by its accessible label, its data stays in the tables
vi.mock("@/components/ui/echart", () => ({
  EChart: ({ label }: { label: string }) => <div role="img" aria-label={label} />,
}));
// The posts table module also exports the data-loading component (server-only helpers) and uses the actions
vi.mock("@/server/admin-session", () => ({ getEditor: vi.fn() }));
vi.mock("@/features/admin/actions", () => ({ changeState: vi.fn() }));
// AI features are off by default (lib/features.ts); a test can switch them on
const features = vi.hoisted(() => ({ AI_ENABLED: false }));
vi.mock("@/lib/features", () => features);

describe("DashboardView", () => {
  afterEach(() => {
    features.AI_ENABLED = false;
  });

  it("shows the key numbers, each linking to its screen", () => {
    render(<DashboardView data={dashboard()} />);
    const metric = (label: string) => screen.getByText(label, { selector: "dt, dt *" }).closest("div") as HTMLElement;

    expect(metric("Total posts")).toHaveTextContent("43");
    expect(metric("To review")).toHaveTextContent("4");
    expect(screen.getByRole("link", { name: "To review" })).toHaveAttribute("href", "/admin/posts");
    expect(metric("Published")).toHaveTextContent("+28 in 7 days");
    expect(metric("Channels tracked")).toHaveTextContent("5of 6 channels");
    expect(metric("Bots active")).toHaveTextContent("1of 3 accounts");
    expect(metric("Searches")).toHaveTextContent("123in 7 days");
    expect(screen.queryByText("AI Automation")).not.toBeInTheDocument();
  });

  it("shows the automation state and silent workers when AI is enabled", () => {
    features.AI_ENABLED = true;
    render(<DashboardView data={dashboard()} />);
    const metric = screen.getByText("AI Automation", { selector: "dt, dt *" }).closest("div") as HTMLElement;
    expect(metric).toHaveTextContent("On0/2 workers online");
    expect(screen.getByRole("list", { name: "Needs attention" })).toHaveTextContent("2 workers are not reporting");
  });

  it("lists the drafts to review, each opening its review screen", () => {
    render(<DashboardView data={dashboard()} />);
    const queue = screen.getByRole("heading", { name: "Posts to review" }).closest("section") as HTMLElement;
    expect(within(queue).getByRole("link", { name: "Khách tố spa mẫu K làm bỏng da sau liệu trình" })).toHaveAttribute(
      "href",
      "/admin/posts/d1",
    );
    // Each draft with the classifier's label before it
    expect(within(queue).getAllByRole("columnheader").map((h) => h.textContent)).toEqual(["#", "Relevance", "Post", "Actions"]);
    expect(within(within(queue).getAllByRole("row")[1]).getAllByRole("cell")[1]).toHaveTextContent(/^(Relevant|Irrelevant|Unknown)$/);
    // The queue opens on Relevant posts, so the link asks for every label
    expect(within(queue).getByRole("link", { name: /See all 4 posts pending review/ })).toHaveAttribute(
      "href",
      "/admin/posts?relevance=all",
    );
  });

  it("ranks hot keywords (by post views) and hot topics with their counts", () => {
    render(<DashboardView data={dashboard()} />);
    const keywords = screen.getByRole("heading", { name: "Hot keywords" }).closest("section") as HTMLElement;
    expect(within(keywords).getAllByRole("listitem").map((li) => li.textContent)).toEqual(["1Spa mẫu K41 views", "2Quận 3, TP.HCM27 views"]);
    const topics = screen.getByRole("heading", { name: "Hot topics" }).closest("section") as HTMLElement;
    expect(within(topics).getByRole("img")).toHaveAccessibleName("Topics chart: Lừa đảo 9, Ẩm thực 4");
    const rows = within(within(topics).getByRole("table", { name: "Posts per topic" })).getAllByRole("row");
    expect(rows[1]).toHaveTextContent("Lừa đảo9");
    const tags = screen.getByRole("heading", { name: "Top tags" }).closest("section") as HTMLElement;
    expect(within(tags).getByRole("img")).toHaveAccessibleName("Tags chart: #spa 3");
  });

  it("charts the daily activity, with the numbers as a table (newest day first)", () => {
    render(<DashboardView data={dashboard()} />);
    const activity = screen.getByRole("heading", { name: "Activity, last 3 days" }).closest("section") as HTMLElement;
    expect(within(activity).getByRole("img")).toHaveAccessibleName("Chart of 3 days: 29 new posts, 24 published");
    const rows = within(within(activity).getByRole("table")).getAllByRole("row");
    expect(rows.map((r) => r.textContent)).toEqual(["DayNew postsPublished", "06/122420", "05/1232", "04/1222"]);
    const keywords = screen.getByRole("heading", { name: "Hot keywords" }).closest("section") as HTMLElement;
    expect(within(keywords).getByRole("img")).toHaveAccessibleName("Chart of post views over 3 days: 180 in all");
  });

  it("calls out the drafts about to be rejected by the system, one line per label, linking to them", () => {
    render(<DashboardView data={dashboard({ expiringDrafts: { relevant: 0, irrelevant: 2, unknown: 5 } })} />);
    const alerts = screen.getByRole("list", { name: "Needs attention" });
    expect(alerts).toHaveTextContent("5 Unknown posts nobody handled will be rejected automatically in the next 4 hours.");
    expect(alerts).toHaveTextContent("2 Irrelevant posts");
    expect(alerts).not.toHaveTextContent(/\d Relevant post/);
    const links = within(alerts).getAllByRole("link", { name: "See posts" }).map((a) => a.getAttribute("href"));
    expect(links).toEqual(expect.arrayContaining(["/admin/posts?relevance=unknown", "/admin/posts?relevance=irrelevant"]));
  });

  it("warns about blocked bots under “Needs attention”; workers are not checked while AI is disabled", () => {
    render(<DashboardView data={dashboard()} />);
    expect(screen.getByRole("heading", { name: "Needs attention" })).toBeInTheDocument();
    const alerts = screen.getByRole("list", { name: "Needs attention" });
    expect(alerts).toHaveTextContent("1 bot account is in checkpoint or error");
    expect(alerts).not.toHaveTextContent("worker");
  });

  it("says when nothing needs attention or review", () => {
    render(
      <DashboardView
        data={dashboard({
          posts: { draft: 0, published: 38, rejected: 1, removed: 0, total: 39 },
          bots: { active: 2 },
          workers: { online: 2, total: 2 },
          reviewQueue: [],
          hotKeywords: [],
        })}
      />,
    );
    expect(screen.queryByRole("list", { name: "Needs attention" })).not.toBeInTheDocument();
    expect(screen.getByText("No posts left to review.")).toBeInTheDocument();
    expect(screen.getByText("No post views yet.")).toBeInTheDocument();
  });

  it("shows messages instead of empty charts when nothing happened", () => {
    const quiet = dashboard().trend.map((d) => ({ ...d, newPosts: 0, published: 0, searches: 0, views: 0 }));
    render(<DashboardView data={dashboard({ trend: quiet, hotKeywords: [], hotTopics: [], hotTags: [] })} />);
    expect(screen.getByText(/No new or published posts in the last 3 days/)).toBeInTheDocument();
    expect(screen.getByText("No post views yet.")).toBeInTheDocument();
    expect(screen.getByText("No new posts yet.")).toBeInTheDocument();
    expect(screen.getByText("No tags yet.")).toBeInTheDocument();
  });
});
