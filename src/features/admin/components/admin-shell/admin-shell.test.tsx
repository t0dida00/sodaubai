import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { NavLinks, activeHref } from "./sidebar-nav";
import { SidebarFrame } from "./sidebar-frame";

describe("activeHref", () => {
  it.each([
    ["/admin", "/admin"],
    ["/admin/posts", "/admin/posts"],
    ["/admin/posts/d1", "/admin/posts"],
    ["/admin/posts/new", "/admin/posts"],
    ["/admin/channels", "/admin/channels"],
    ["/admin/settings", "/admin/settings"],
    ["/admin/monitor", "/admin/monitor"],
    ["/admin/monitor/crawl", "/admin/monitor/crawl"],
    ["/admin/monitor/takedowns", "/admin/monitor/takedowns"],
    ["/admin/automation", null],
    ["/admin/unknown", null],
  ])("%s → %s", (path, href) => {
    expect(activeHref(path)).toBe(href);
  });
});

describe("NavLinks", () => {
  it("lists the admin screens (no AI Automation while AI is disabled) and marks the current one", () => {
    render(<NavLinks active="/admin/channels" badges={{ "/admin/posts": <span>4</span> }} />);
    const links = screen.getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual([
      "Dashboard",
      "Posts4",
      "Channels",
      "Revoke requests",
      "Bot account",
      "Settings",
    ]);
    expect(screen.getByRole("link", { name: "Channels" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });
});

describe("Monitor tree", () => {
  it("shows the logs as a tree under Monitor while one is open, marks it and highlights its group", () => {
    render(<NavLinks active="/admin/monitor/posts" />);
    const tree = screen.getByRole("list", { name: "Monitor" });
    expect(screen.getByRole("link", { name: "Post log" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Post log" })).toHaveAttribute("href", "/admin/monitor/posts");
    expect(tree).toContainElement(screen.getByRole("link", { name: "Crawl log" }));
    const group = screen.getByRole("button", { name: "Monitor" });
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(group).toHaveClass("font-semibold");
  });

  it("collapses and expands the logs from the whole row", async () => {
    const user = userEvent.setup();
    render(<NavLinks active="/admin/monitor/posts" />);
    await user.click(screen.getByText("Monitor"));
    expect(screen.queryByRole("list", { name: "Monitor" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Monitor" })).toHaveAttribute("aria-expanded", "false");
    await user.click(screen.getByRole("button", { name: "Monitor" }));
    expect(screen.getByRole("link", { name: "Settings log" })).toBeInTheDocument();
  });

  it("starts collapsed on other pages", () => {
    render(<NavLinks active="/admin/posts" />);
    expect(screen.getByRole("button", { name: "Monitor" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("link", { name: "Crawl log" })).not.toBeInTheDocument();
  });
});

describe("SidebarFrame", () => {
  const renderFrame = () =>
    render(
      <SidebarFrame brand={<span>Brand</span>}>
        <a href="/admin/bots">Bot account</a>
      </SidebarFrame>,
    );

  it("opens the drawer from the menu button and closes it with Esc", async () => {
    const user = userEvent.setup();
    renderFrame();
    const menu = screen.getByRole("button", { name: "Open admin menu" });
    expect(menu).toHaveAttribute("aria-expanded", "false");

    await user.click(menu);
    expect(menu).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("button", { name: "Close menu" })).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(menu).toHaveAttribute("aria-expanded", "false");
  });

  it("closes the drawer when a link is followed", async () => {
    const user = userEvent.setup();
    renderFrame();
    await user.click(screen.getByRole("button", { name: "Open admin menu" }));
    const link = screen.getByRole("link", { name: "Bot account" });
    link.addEventListener("click", (e) => e.preventDefault()); // jsdom does not navigate
    await user.click(link);
    expect(screen.getByRole("button", { name: "Open admin menu" })).toHaveAttribute("aria-expanded", "false");
  });
});
