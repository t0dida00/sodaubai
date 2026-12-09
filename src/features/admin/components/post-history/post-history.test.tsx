import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { AuditEntry } from "@/types/admin";
import { PostHistory, describeAction } from "./post-history";

const at = "2026-12-06T22:00:00+07:00";

describe("PostHistory", () => {
  it("describes each kind of action in plain words", () => {
    expect(describeAction({ action: "state", details: { from: "draft", to: "published" }, editor: "A", at })).toBe(
      "Moved from “Pending review” to “Published”",
    );
    expect(describeAction({ action: "update", details: { fields: ["summary", "tags"] }, editor: "A", at })).toBe(
      "Edited title, tags",
    );
    expect(describeAction({ action: "links", details: { count: 2 }, editor: "A", at })).toBe(
      "Updated news sources (2 links)",
    );
    expect(describeAction({ action: "create", details: { origin: "manual" }, editor: "A", at })).toBe(
      "Posted manually (draft)",
    );
  });

  it("shows who did it and when", () => {
    render(<PostHistory history={[{ action: "links", details: { count: 0 }, editor: "Biên tập A", at }]} />);
    expect(screen.getByText("Removed all news sources")).toBeInTheDocument();
    const row = screen.getAllByRole("row")[1];
    expect(row).toHaveTextContent("Biên tập A");
    expect(row).toHaveTextContent("22:00 · 06/12/2026");
  });

  it("says so when nothing has been done yet", () => {
    render(<PostHistory history={[]} />);
    expect(screen.getByText(/No actions on this post yet/)).toBeInTheDocument();
  });

  it("says the system rejected a draft nobody handled, and names the system as who did it", () => {
    const entry = { action: "state", details: { from: "draft", to: "rejected", auto: true }, editor: "", at } as const;
    expect(describeAction(entry)).toBe("Rejected automatically: nobody handled it within 24 hours");
    render(<PostHistory history={[entry]} />);
    const row = screen.getAllByRole("row")[1];
    expect(row).toHaveTextContent("Rejected automatically");
    expect(row).toHaveTextContent("System");
  });

  it("says why a post was taken down when the change has a reason", () => {
    expect(
      describeAction({ action: "state", details: { from: "published", to: "removed", reason: "privacy", note: "ảnh có mặt trẻ em" }, editor: "A", at }),
    ).toBe("Moved from “Published” to “Revoked”. Reason: Ảnh hưởng quyền riêng tư — ảnh có mặt trẻ em");
  });

  it("says when a state change was made from the Telegram chat", () => {
    expect(describeAction({ action: "state", details: { from: "draft", to: "published", via: "telegram" } } as AuditEntry)).toBe(
      "Moved from “Pending review” to “Published” from Telegram",
    );
  });
});
