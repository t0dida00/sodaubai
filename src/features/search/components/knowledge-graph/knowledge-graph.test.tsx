import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { KnowledgeGraph } from "./knowledge-graph";
import { GROUPS } from "@/server/mock/groups";
import { CATEGORY_LABEL } from "@/lib/constants";
import type { MetaResponse, TrackedGroup } from "@/types/post";

const group = (over: Partial<TrackedGroup> = {}): TrackedGroup => ({
  id: "g1",
  name: "Hóng biến Hà Nội",
  url: "https://example.com/g1",
  logo: "/mock/groups/hong-bien-ha-noi.svg",
  members: 1000,
  postCount: 3,
  ...over,
});

const meta = (groups: TrackedGroup[]): MetaResponse => ({
  lastUpdated: "2026-12-09T10:00:00+07:00",
  groupsFollowed: groups.length,
  groups,
  topics: [{ value: "lua-dao", count: 2 }],
  keywords: [],
});

describe("KnowledgeGraph", () => {
  it("draws at most twenty groups and thirty tags, with no two names on top of each other", () => {
    const groups = Array.from({ length: 25 }, (_, i) => group({ id: `g${i}`, name: `Nhóm số ${i}`, logo: null }));
    const topics = Object.keys(CATEGORY_LABEL).map((value) => ({ value, count: 1 })) as MetaResponse["topics"];
    render(<KnowledgeGraph data={{ ...meta(groups), topics }} />);

    expect(screen.getByText(/^Sơ đồ: 20 nguồn tin và \d+ chủ đề/)).toBeInTheDocument();
    expect(screen.getByText("Nhóm số 19")).toBeInTheDocument();
    expect(screen.queryByText("Nhóm số 20")).not.toBeInTheDocument();
    expect(screen.getAllByText(/^#/).length).toBeLessThanOrEqual(30);

    // Every group sits far enough from the others that their names do not overlap
    const seats = screen
      .getAllByText(/^Nhóm số \d+$/)
      .map((el) => el.closest("li") as HTMLElement)
      .map((li) => ({ x: parseFloat(li.style.left), y: parseFloat(li.style.top) }));
    expect(seats).toHaveLength(20);
    for (let i = 0; i < seats.length; i++) {
      for (let j = i + 1; j < seats.length; j++) {
        // The box is 900x740, so a label is about 12.7% of the width and 7.8% of the height
        const apart = Math.abs(seats[i].x - seats[j].x) >= 12.6 || Math.abs(seats[i].y - seats[j].y) >= 7.8;
        expect(apart, `groups ${i} and ${j} overlap`).toBe(true);
      }
    }
  });

  it("draws a followed group's avatar instead of a plain dot", () => {
    const { container } = render(<KnowledgeGraph data={meta([group()])} />);
    // The avatar is decorative (alt=""): the group's name sits beside it, so a screen reader is not told twice
    const img = container.querySelector("img");
    expect(img).toHaveAttribute("src", expect.stringContaining("hong-bien-ha-noi"));
    expect(img).toHaveAttribute("alt", "");
  });

  it("falls back to the group's initials when it has no picture", () => {
    render(<KnowledgeGraph data={meta([group({ logo: null, name: "Cư dân Thủ Đức" })])} />);
    // initials() takes the last two words: "Thủ Đức" → "TĐ"
    expect(screen.getByText("TĐ")).toBeInTheDocument();
  });

  it("names every followed group, whatever its picture", () => {
    const groups = GROUPS.slice(0, 3).map((g) => ({ ...g, postCount: 1 }) as TrackedGroup);
    render(<KnowledgeGraph data={meta(groups)} />);
    for (const g of groups) expect(screen.getByText(g.name)).toBeInTheDocument();
  });

  it("shows sample sources without an avatar while no group is followed", () => {
    const { container } = render(<KnowledgeGraph data={meta([])} />);
    expect(container.querySelector("img")).toBeNull();
    expect(screen.getByText("Group review")).toBeInTheDocument();
  });
});
