import { useCallback, useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { Download, Plus, Upload } from "lucide-react";
import { accountApi, transactionApi } from "../lib/api";
import { formatCurrency, humanizeError } from "../lib/format";
import type { AccountInput, PageResponse, SelectOption, Transaction, TransactionInput } from "../types";

const PAGE_SIZE = 10;

const emptyInput: TransactionInput = {
  accountId: "",
  categoryId: "",
  type: "EXPENSE",
  amount: 0,
  description: "",
  merchant: "",
  transactionDate: new Date().toISOString().slice(0, 10),
};

function SkeletonRows() {
  return (
    <div className="space-y-3 p-5">
      {Array.from({ length: 5 }, (_, index) => <div key={index} className="skeleton h-14 rounded-xl" />)}
    </div>
  );
}

function TransactionDialog({
  initial,
  accounts,
  categories,
  createdAccount,
  busy,
  error,
  onClose,
  onAddAccount,
  onSave,
}: {
  initial: TransactionInput;
  accounts: SelectOption[];
  categories: SelectOption[];
  createdAccount: SelectOption | null;
  busy: boolean;
  error: string;
  onClose: () => void;
  onAddAccount: () => void;
  onSave: (input: TransactionInput) => void;
}) {
  const [form, setForm] = useState(initial);

  useEffect(() => {
    if (createdAccount) {
      setForm((current) => ({ ...current, accountId: createdAccount.id }));
    }
  }, [createdAccount]);

  function update<K extends keyof TransactionInput>(key: K, value: TransactionInput[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSave({ ...form, amount: Number(form.amount) });
  }

  const matchingCategories = categories.filter((category) => !category.type || category.type === form.type);

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="transaction-dialog-title" className="my-auto w-full max-w-[620px] rounded-dash-card border border-dash-line bg-dash-surface p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,.45)] md:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff]">{initial.description ? "Update a record" : "Add to your ledger"}</p>
            <h2 id="transaction-dialog-title" className="mt-2 text-2xl font-bold tracking-[-0.04em] text-dash-ink">{initial.description ? "Edit transaction" : "New transaction"}</h2>
          </div>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-line text-xl text-muted hover:bg-canvas" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        <form className="grid gap-4 sm:grid-cols-2" onSubmit={submit}>
          <label className="field-label">Type
            <select className="field-input" value={form.type} onChange={(event) => { update("type", event.target.value as TransactionInput["type"]); update("categoryId", ""); }}>
              <option value="EXPENSE">Expense</option><option value="INCOME">Income</option>
            </select>
          </label>
          <label className="field-label">Amount
            <input className="field-input" min="0.01" step="0.01" type="number" required value={form.amount || ""} onChange={(event) => update("amount", Number(event.target.value))} placeholder="0.00" />
          </label>
          <div className="space-y-2">
            <label className="field-label">Account
              <select className="field-input" required value={form.accountId} onChange={(event) => update("accountId", event.target.value)}>
                <option value="">Choose account</option>{accounts.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}
              </select>
            </label>
            {!accounts.length && <p className="text-xs text-muted">Create an account before saving a transaction.</p>}
            <button type="button" className="text-left text-xs font-semibold text-accent hover:underline" onClick={onAddAccount}>＋ Add account</button>
          </div>
          <label className="field-label">Category
            <select className="field-input" required value={form.categoryId} onChange={(event) => update("categoryId", event.target.value)}>
              <option value="">Choose category</option>{matchingCategories.map((option) => <option value={option.id} key={option.id}>{option.name}</option>)}
            </select>
          </label>
          <label className="field-label sm:col-span-2">Description
            <input className="field-input" type="text" required value={form.description} onChange={(event) => update("description", event.target.value)} placeholder="What was this for?" />
          </label>
          <label className="field-label">Merchant
            <input className="field-input" type="text" value={form.merchant} onChange={(event) => update("merchant", event.target.value)} placeholder="Optional" />
          </label>
          <label className="field-label">Date
            <input className="field-input" type="date" required value={form.transactionDate} onChange={(event) => update("transactionDate", event.target.value)} />
          </label>
          {error && <p role="alert" className="text-sm text-rose-600 sm:col-span-2">{error}</p>}
          <div className="mt-2 flex justify-end gap-3 sm:col-span-2">
            <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button-primary" disabled={busy || !accounts.length || !categories.length}>{busy ? "Saving…" : "Save transaction"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

function AccountDialog({
  onClose,
  onSave,
}: {
  onClose: () => void;
  onSave: (input: AccountInput) => Promise<void>;
}) {
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountInput["type"]>("CHECKING");
  const [currency, setCurrency] = useState("USD");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await onSave({ name: name.trim(), type, currency });
      onClose();
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] grid place-items-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-sm" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="account-dialog-title" className="my-auto w-full max-w-[480px] rounded-dash-card border border-dash-line bg-dash-surface p-5 shadow-[0_30px_90px_-30px_rgba(15,23,42,.45)] md:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff]">Organize your money</p>
            <h2 id="account-dialog-title" className="mt-2 text-2xl font-bold tracking-[-0.04em] text-dash-ink">Add an account</h2>
          </div>
          <button type="button" className="grid h-10 w-10 place-items-center rounded-xl border border-line text-xl text-muted hover:bg-canvas" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        <form className="grid gap-4" onSubmit={(event) => void submit(event)}>
          <label className="field-label">Account name
            <input className="field-input" required maxLength={100} value={name} onChange={(event) => setName(event.target.value)} placeholder="Everyday checking" />
          </label>
          <label className="field-label">Account type
            <select className="field-input" value={type} onChange={(event) => setType(event.target.value as AccountInput["type"])}>
              <option value="CHECKING">Checking</option>
              <option value="SAVINGS">Savings</option>
              <option value="CASH">Cash</option>
              <option value="CREDIT_CARD">Credit card</option>
              <option value="OTHER">Other</option>
            </select>
          </label>
          <label className="field-label">Currency code
            <input className="field-input uppercase" required maxLength={3} pattern="[A-Z]{3}" value={currency} onChange={(event) => setCurrency(event.target.value.toUpperCase())} placeholder="USD" />
          </label>
          {error && <p role="alert" className="text-sm text-rose-600">{error}</p>}
          <div className="mt-2 flex justify-end gap-3">
            <button type="button" className="button-quiet" onClick={onClose}>Cancel</button>
            <button type="submit" className="button-primary" disabled={busy || !name.trim()}>{busy ? "Saving…" : "Save account"}</button>
          </div>
        </form>
      </section>
    </div>
  );
}

export function TransactionsPage() {
  const [page, setPage] = useState<PageResponse<Transaction> | null>(null);
  const [accounts, setAccounts] = useState<SelectOption[]>([]);
  const [categories, setCategories] = useState<SelectOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [dialogError, setDialogError] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);
  const [createdAccount, setCreatedAccount] = useState<SelectOption | null>(null);
  const [csvBusy, setCsvBusy] = useState(false);
  const [csvMessage, setCsvMessage] = useState("");
  const [editing, setEditing] = useState<Transaction | null>(null);
  const [filters, setFilters] = useState({ startDate: "", endDate: "", type: "", categoryId: "" });
  const [pageNumber, setPageNumber] = useState(0);

  const loadPage = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params: Record<string, string | number> = { page: pageNumber, size: PAGE_SIZE };
      if (filters.startDate) params.from = filters.startDate;
      if (filters.endDate) params.to = filters.endDate;
      if (filters.type) params.type = filters.type;
      if (filters.categoryId) params.categoryId = filters.categoryId;
      setPage(await transactionApi.list(params));
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setLoading(false);
    }
  }, [filters, pageNumber]);

  useEffect(() => { void loadPage(); }, [loadPage]);
  useEffect(() => {
    transactionApi.options()
      .then(({ accounts: accountOptions, categories: categoryOptions }) => {
        setAccounts(accountOptions);
        setCategories(categoryOptions);
      })
      .catch((requestError: unknown) => setError(humanizeError(requestError)));
  }, []);

  function changeFilter(key: keyof typeof filters, value: string) {
    setPageNumber(0);
    setFilters((current) => ({ ...current, [key]: value }));
  }

  function inputFromTransaction(transaction: Transaction): TransactionInput {
    return {
      accountId: transaction.accountId,
      categoryId: transaction.categoryId,
      type: transaction.type.toUpperCase() === "INCOME" ? "INCOME" : "EXPENSE",
      amount: transaction.amount,
      description: transaction.description,
      merchant: transaction.merchant ?? "",
      transactionDate: transaction.transactionDate.slice(0, 10),
    };
  }

  function openNew() {
    setEditing(null);
    setDialogError("");
    setCreatedAccount(null);
    setDialogOpen(true);
  }

  function openEdit(transaction: Transaction) {
    setEditing(transaction);
    setDialogError("");
    setCreatedAccount(null);
    setDialogOpen(true);
  }

  async function saveAccount(input: AccountInput) {
    const savedAccount = await accountApi.create(input);
    const option = { id: savedAccount.id, name: savedAccount.name, type: savedAccount.type };
    setAccounts((current) => [...current, option].sort((left, right) => left.name.localeCompare(right.name)));
    setCreatedAccount(option);
  }

  async function saveTransaction(input: TransactionInput) {
    setBusy(true);
    setDialogError("");
    try {
      if (editing) await transactionApi.update(editing.id, input);
      else await transactionApi.create(input);
      setDialogOpen(false);
      await loadPage();
    } catch (requestError) {
      setDialogError(humanizeError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function removeTransaction(transaction: Transaction) {
    if (!window.confirm(`Delete “${transaction.description}”? This cannot be undone.`)) return;
    setBusy(true);
    setError("");
    try {
      await transactionApi.remove(transaction.id);
      await loadPage();
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setBusy(false);
    }
  }

  async function importCsv(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file) return;
    setCsvBusy(true);
    setError("");
    setCsvMessage("");
    try {
      const result = await transactionApi.importCsv(file);
      setCsvMessage(`${result.importedCount} transaction${result.importedCount === 1 ? "" : "s"} imported.`);
      await loadPage();
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setCsvBusy(false);
    }
  }

  async function exportCsv() {
    setCsvBusy(true);
    setError("");
    setCsvMessage("");
    try {
      const blob = await transactionApi.exportCsv();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "finsight-transactions.csv";
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch (requestError) {
      setError(humanizeError(requestError));
    } finally {
      setCsvBusy(false);
    }
  }

  const transactions = page?.content ?? [];
  const totalPages = page?.totalPages ?? 0;

  return (
    <div className="space-y-5 pb-16 sm:space-y-6">
      <section className="mb-2 flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div className="animate-rise">
          <span className="inline-flex rounded-full bg-dash-surface/75 px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1677ff] shadow-[0_3px_12px_rgba(15,23,42,.04)]">Everyday details</span>
          <h1 className="mt-3 text-3xl font-bold tracking-[-0.06em] text-dash-ink sm:text-4xl">Transactions</h1>
          <p className="mt-2 max-w-[60ch] text-sm leading-6 text-dash-muted">A searchable record of the money moving through your accounts.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-full border border-dash-line bg-dash-surface px-4 text-xs font-semibold text-dash-ink shadow-dash-card transition hover:bg-dash-tile" onClick={() => setAccountDialogOpen(true)}>＋ <span>Add account</span></button>
          <label className="inline-flex min-h-11 cursor-pointer items-center gap-2 self-start rounded-full border border-dash-line bg-dash-surface px-4 text-xs font-semibold text-dash-ink shadow-dash-card transition hover:bg-dash-tile md:self-auto">
            <Upload size={15} />
            {csvBusy ? "Working…" : "Import CSV"}
            <input className="sr-only" type="file" accept=".csv,text/csv" aria-label="Import transactions CSV" disabled={csvBusy} onChange={(event) => void importCsv(event)} />
          </label>
          <button type="button" className="inline-flex min-h-11 items-center gap-2 self-start rounded-full border border-dash-line bg-dash-surface px-4 text-xs font-semibold text-dash-ink shadow-dash-card transition hover:bg-dash-tile md:self-auto" onClick={() => void exportCsv()} disabled={csvBusy}><Download size={15} />Export CSV</button>
          <button type="button" className="inline-flex min-h-11 items-center gap-2 self-start rounded-full bg-[#1677ff] px-5 text-xs font-bold text-white shadow-[0_10px_24px_rgba(22,119,255,.24)] transition hover:bg-[#1168df] active:scale-[0.98] md:self-auto" onClick={openNew}><Plus size={15} />Add transaction</button>
        </div>
      </section>

      {csvMessage && <p role="status" className="rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-4 text-sm text-emerald-800">{csvMessage}</p>}
      <section aria-label="Filter transactions" className="dashboard-card grid gap-3 rounded-dash-card border border-dash-line bg-dash-surface p-5 shadow-dash-card sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
        <label className="field-label">From date<input className="field-input" type="date" value={filters.startDate} onChange={(event) => changeFilter("startDate", event.target.value)} /></label>
        <label className="field-label">To date<input className="field-input" type="date" value={filters.endDate} onChange={(event) => changeFilter("endDate", event.target.value)} /></label>
        <label className="field-label">Type
          <select className="field-input" value={filters.type} onChange={(event) => changeFilter("type", event.target.value)}>
            <option value="">All types</option><option value="INCOME">Income</option><option value="EXPENSE">Expense</option>
          </select>
        </label>
        <label className="field-label">Category
          <select className="field-input" value={filters.categoryId} onChange={(event) => changeFilter("categoryId", event.target.value)}>
            <option value="">All categories</option>{categories.map((category) => <option value={category.id} key={category.id}>{category.name}</option>)}
          </select>
        </label>
        <button type="button" className="button-quiet h-12" onClick={() => { setFilters({ startDate: "", endDate: "", type: "", categoryId: "" }); setPageNumber(0); }}>Clear</button>
      </section>

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-5 py-4 text-sm text-rose-800"><span>{error}</span><button type="button" className="font-semibold underline" onClick={() => void loadPage()}>Try again</button></div>}

      <section className="dashboard-card overflow-hidden rounded-dash-card border border-dash-line bg-dash-surface shadow-dash-card">
        <div className="flex items-center justify-between border-b border-dash-line px-5 py-4 md:px-7">
          <div><h2 className="font-bold text-dash-ink">All activity</h2><p className="mt-1 text-xs text-dash-muted">{page?.totalElements ?? 0} records</p></div>
          <span className="rounded-full bg-dash-tile px-3 py-1.5 text-xs text-dash-muted">Page {(page?.number ?? 0) + 1} of {totalPages || 1}</span>
        </div>
        {loading ? <SkeletonRows /> : transactions.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead className="bg-dash-tile/60 text-[10px] uppercase tracking-[0.15em] text-dash-muted">
                  <tr><th className="px-5 py-4 font-semibold md:px-7">Transaction</th><th className="px-4 py-4 font-semibold">Category</th><th className="px-4 py-4 font-semibold">Account</th><th className="px-4 py-4 font-semibold">Date</th><th className="px-4 py-4 text-right font-semibold">Amount</th><th className="px-5 py-4 md:px-7"><span className="sr-only">Actions</span></th></tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {transactions.map((transaction) => {
                    const income = transaction.type.toUpperCase() === "INCOME";
                    return (
                      <tr className="transition-colors duration-300 hover:bg-dash-tile/60" key={transaction.id}>
                        <td className="px-5 py-4 md:px-7">
                          <p className="max-w-[260px] truncate text-sm font-medium text-ink">{transaction.description}</p>
                          {transaction.merchant && <p className="mt-1 text-xs text-muted">{transaction.merchant}</p>}
                        </td>
                        <td className="px-4 py-4"><span className="rounded-full bg-canvas px-3 py-1.5 text-xs text-muted">{transaction.categoryName}</span></td>
                        <td className="px-4 py-4 text-sm text-muted">{transaction.accountName}</td>
                        <td className="px-4 py-4 text-sm text-muted">{new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", year: "numeric" }).format(new Date(`${transaction.transactionDate.slice(0, 10)}T00:00:00`))}</td>
                        <td className={`px-4 py-4 text-right font-mono text-sm font-medium tabular-nums ${income ? "text-accent" : "text-ink"}`}>{income ? "+" : "−"}{formatCurrency(transaction.amount)}</td>
                        <td className="px-5 py-4 text-right md:px-7">
                          <div className="flex justify-end gap-1">
                            <button type="button" className="table-action" onClick={() => openEdit(transaction)} aria-label={`Edit ${transaction.description}`}>Edit</button>
                            <button type="button" className="table-action text-rose-600 hover:bg-rose-50" onClick={() => void removeTransaction(transaction)} disabled={busy} aria-label={`Delete ${transaction.description}`}>Delete</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="flex items-center justify-between border-t border-dash-line px-5 py-4 md:px-7">
              <p className="text-xs text-muted">Showing {transactions.length} of {page?.totalElements ?? 0}</p>
              <div className="flex gap-2">
                <button type="button" className="button-quiet min-h-10 px-4" disabled={pageNumber <= 0 || loading} onClick={() => setPageNumber((value) => Math.max(0, value - 1))}>Previous</button>
                <button type="button" className="button-quiet min-h-10 px-4" disabled={pageNumber + 1 >= totalPages || loading} onClick={() => setPageNumber((value) => value + 1)}>Next</button>
              </div>
            </div>
          </>
        ) : (
          <div className="grid min-h-64 place-items-center px-6 py-12 text-center">
            <div className="max-w-sm">
              <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#1677ff]/10 font-mono text-sm text-[#1677ff]">01</span>
              <h3 className="mt-4 font-bold text-dash-ink">Nothing to show just yet</h3>
              <p className="mt-2 text-sm leading-6 text-dash-muted">Try adjusting your filters or add your first transaction to start building a clear picture.</p>
              <button type="button" className="mt-5 inline-flex min-h-11 items-center rounded-full bg-[#1677ff] px-5 text-xs font-bold text-white shadow-[0_10px_24px_rgba(22,119,255,.24)]" onClick={openNew}>Add transaction</button>
            </div>
          </div>
        )}
      </section>

      {dialogOpen && (
        <TransactionDialog
          initial={editing ? inputFromTransaction(editing) : { ...emptyInput }}
          accounts={accounts}
          categories={categories}
          createdAccount={createdAccount}
          busy={busy}
          error={dialogError}
          onClose={() => setDialogOpen(false)}
          onAddAccount={() => setAccountDialogOpen(true)}
          onSave={(input) => void saveTransaction(input)}
        />
      )}
      {accountDialogOpen && <AccountDialog onClose={() => setAccountDialogOpen(false)} onSave={saveAccount} />}
    </div>
  );
}
