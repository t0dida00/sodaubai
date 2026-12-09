import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { TagChip } from "./tag-chip";

it("TagChip nền xám nhạt, chữ thường và dấu # phía trước", () => {
  render(<TagChip label="Ẩu đả" />);
  const chip = screen.getByText("#Ẩu đả");
  expect(chip).toHaveClass("bg-surface", "text-ink");
  expect(chip).not.toHaveClass("bg-ink", "text-white");
});
