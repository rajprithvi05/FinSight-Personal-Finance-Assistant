import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AssistantResult } from "./AssistantResult";

describe("AssistantResult", () => {
  it("renders the answer and reveals SQL and tabular values on demand", () => {
    render(
      <AssistantResult
        result={{
          answer: "Dining came to $42.50.",
          sql: "SELECT amount FROM transactions;",
          columns: ["merchant", "amount"],
          rows: [{ merchant: "<script>alert(1)</script>", amount: 42.5 }],
        }}
      />,
    );

    expect(screen.getByText("Dining came to $42.50.")).toBeInTheDocument();
    expect(screen.queryByText("SELECT amount FROM transactions;")).not.toBeVisible();
    fireEvent.click(screen.getByText("View query and results"));
    expect(screen.getByText("SELECT amount FROM transactions;")).toBeVisible();
    expect(screen.getByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(document.querySelector("tbody script")).toBeNull();
  });
});
