import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AuthForm } from "./AuthForm";

describe("AuthForm", () => {
  it("submits the normalized email and password", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<AuthForm mode="login" onSubmit={onSubmit} onModeChange={vi.fn()} />);

    fireEvent.change(screen.getByLabelText("Email address"), { target: { value: "  sam@example.com " } });
    fireEvent.change(screen.getByLabelText("Password"), { target: { value: "thoughtful123" } });
    fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("sam@example.com", "thoughtful123"));
  });

  it("shows a sign-up action in registration mode", () => {
    render(<AuthForm mode="register" onSubmit={vi.fn()} onModeChange={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: "Create account" }).find((button) => button.getAttribute("type") === "submit")).toBeInTheDocument();
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
  });
});
