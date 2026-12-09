import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Button, IconButton, buttonClass } from "./button";

describe("Button", () => {
  it("is a button of type button unless told otherwise, with the size's classes", () => {
    render(<Button size="sm">Lưu</Button>);
    const button = screen.getByRole("button", { name: "Lưu" });
    expect(button).toHaveAttribute("type", "button");
    expect(button.className).toContain("h-8");
  });

  it("buttonClass is the same look, for links that act as buttons", () => {
    expect(buttonClass("primary", "mt-2", "sm")).toContain("mt-2");
    expect(buttonClass("danger")).toContain("text-danger");
  });
});

describe("IconButton", () => {
  it("shows only the icon; the label names it and is its tooltip", () => {
    render(<IconButton label="Tạm dừng" icon={<svg aria-hidden />} />);
    const button = screen.getByRole("button", { name: "Tạm dừng" });
    expect(button).toHaveAttribute("title", "Tạm dừng");
    expect(button).toHaveTextContent("");
    expect(button.className).toContain("size-8");
    expect(button.querySelector("svg")).not.toBeNull();
  });

  it("passes on the variant and the other button props", () => {
    render(<IconButton label="Bỏ qua" icon={<svg aria-hidden />} variant="danger" disabled aria-describedby="row-1" />);
    const button = screen.getByRole("button", { name: "Bỏ qua" });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute("aria-describedby", "row-1");
    expect(button.className).toContain("text-danger");
  });
});
