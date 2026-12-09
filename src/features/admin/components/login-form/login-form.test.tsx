import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { login } from "@/features/admin/actions";
import { LoginForm } from "./login-form";

vi.mock("@/features/admin/actions", () => ({ login: vi.fn(async () => ({ error: "Wrong email or password" })) }));

describe("LoginForm", () => {
  it("sends email and password, shows the error and keeps the email", async () => {
    const user = userEvent.setup();
    render(<LoginForm />);
    await user.type(screen.getByLabelText("Email"), "bt@sodaubai.vn");
    await user.type(screen.getByLabelText("Password"), "sai-mat-khau-123");
    await user.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Wrong email or password");
    const fd = vi.mocked(login).mock.calls[0][1];
    expect(fd.get("email")).toBe("bt@sodaubai.vn");
    expect(screen.getByLabelText("Email")).toHaveValue("bt@sodaubai.vn");
  });
});
