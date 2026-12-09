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
      "Request posts",
      "Revoke requests",
      "Bot account",
      "Monitor",
      "Settings",
    ]);
    expect(screen.getByRole("link", { name: "Channels" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "Dashboard" })).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Dashboard" })).not.toHaveAttribute("aria-current");
  });
});

describe("Monitor tree", () => {
  it("opens the Monitor at its first section and lists its logs as jumps, marking the section in the hash", () => {
    render(<NavLinks active="/admin/monitor" hash="#posts" />);
    expect(screen.getByRole("link", { name: "Monitor" })).toHaveAttribute("href", "/admin/monitor#crawl");
    expect(screen.getByRole("link", { name: "Monitor" })).toHaveClass("font-semibold");
    expect(screen.getByRole("link", { name: "Monitor" })).not.toHaveClass("bg-surface"); // the section is marked, not the group
    const tree = screen.getByRole("list", { name: "Monitor" });
    expect(screen.getByRole("link", { name: "Post log" })).toHaveAttribute("href", "/admin/monitor#posts");
    expect(screen.getByRole("link", { name: "Post log" })).toHaveAttribute("aria-current", "location");
    expect(screen.getByRole("link", { name: "Crawl log" })).not.toHaveAttribute("aria-current");
    expect(tree).toContainElement(screen.getByRole("link", { name: "Settings log" }));
    expect(screen.getByRole("button", { name: "Hide the Monitor sections" })).toHaveAttribute("aria-expanded", "true");
  });

  it("collapses and expands the logs from the caret, and the Monitor link opens them again", async () => {
    const user = userEvent.setup();
    render(<NavLinks active="/admin/monitor" />);
    await user.click(screen.getByRole("button", { name: "Hide the Monitor sections" }));
    expect(screen.queryByRole("list", { name: "Monitor" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Show the Monitor sections" }));
    expect(screen.getByRole("link", { name: "Settings log" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Hide the Monitor sections" }));
    await user.click(screen.getByRole("link", { name: "Monitor" }));
    expect(screen.getByRole("list", { name: "Monitor" })).toBeInTheDocument();
  });

  it("starts collapsed on other pages", () => {
    render(<NavLinks active="/admin/posts" />);
    expect(screen.getByRole("button", { name: "Show the Monitor sections" })).toHaveAttribute("aria-expanded", "false");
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
