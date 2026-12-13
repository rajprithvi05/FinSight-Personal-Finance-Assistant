import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { DashboardCard } from "./DashboardCard";
import { DeltaBadge } from "./DashboardPrimitives";

describe("DashboardCard", () => {
  it("opens the card in a dialog and closes it from the dialog control", () => {
    render(
      <DashboardCard title="Monthly spending">
        <p>Card content</p>
      </DashboardCard>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Expand Monthly spending" }));
    expect(screen.getByRole("dialog", { name: "Monthly spending" })).toBeInTheDocument();
    expect(screen.getByText("Card content")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Expand Monthly spending" }));
    fireEvent.click(screen.getByRole("button", { name: "Close expanded card" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("uses the inverse color meaning for spending changes", () => {
    const { container, rerender } = render(<DeltaBadge value={12} invert />);
    expect(container.querySelector("span.inline-flex")).toHaveClass("text-dash-negative");

    rerender(<DeltaBadge value={-8} invert />);
    expect(container.querySelector("span.inline-flex")).toHaveClass("text-dash-positive");
  });
});
