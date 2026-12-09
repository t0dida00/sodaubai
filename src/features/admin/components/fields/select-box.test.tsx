import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { SelectBox } from "./fields";

it("replaces the browser's arrow with a caret 12px from the edge, and keeps the text clear of it", () => {
  render(
    <SelectBox aria-label="Bot" defaultValue="b" className="h-10">
      <option value="a">A</option>
      <option value="b">B</option>
    </SelectBox>,
  );
  const select = screen.getByRole("combobox", { name: "Bot" });
  expect(select).toHaveValue("b");
  expect(select).toHaveClass("appearance-none", "pr-9", "px-3", "h-10");
  const caret = select.parentElement!.querySelector("svg")!;
  expect(caret).toHaveClass("right-3", "pointer-events-none");
  expect(caret).toHaveAttribute("aria-hidden", "true");
});
