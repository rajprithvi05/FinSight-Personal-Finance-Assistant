import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { accountApi, transactionApi } from "../lib/api";
import { TransactionsPage } from "./TransactionsPage";

vi.mock("../lib/api", () => ({
  accountApi: { create: vi.fn() },
  transactionApi: {
    options: vi.fn(),
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    importCsv: vi.fn(),
    exportCsv: vi.fn(),
  },
}));

describe("TransactionsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(transactionApi.options).mockResolvedValue({
      accounts: [],
      categories: [{ id: "food", name: "Food & Dining", type: "EXPENSE" }],
    });
    vi.mocked(transactionApi.list).mockResolvedValue({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 0,
      size: 10,
    });
    vi.mocked(accountApi.create).mockResolvedValue({
      id: "account-1",
      name: "Everyday checking",
      type: "CHECKING",
    });
  });

  it("creates and selects an account from the transaction dialog", async () => {
    render(<TransactionsPage />);

    await screen.findByText("Nothing to show just yet");
    fireEvent.click(screen.getAllByRole("button", { name: /Add transaction/ })[0]);
    fireEvent.click(within(screen.getByRole("dialog", { name: "New transaction" })).getByRole("button", { name: /Add account/ }));

    fireEvent.change(screen.getByLabelText("Account name"), {
      target: { value: "Everyday checking" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Save account" }));

    await waitFor(() => {
      expect(accountApi.create).toHaveBeenCalledWith({
        name: "Everyday checking",
        type: "CHECKING",
        currency: "USD",
      });
    });
    await waitFor(() => expect(screen.getByLabelText("Account")).toHaveValue("account-1"));
    expect(screen.getByRole("button", { name: "Save transaction" })).toBeEnabled();
  });
});
