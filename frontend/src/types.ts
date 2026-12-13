export interface AuthUser {
  id: number | string;
  email: string;
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresIn: number;
  user: AuthUser;
}

export interface Transaction {
  id: number | string;
  accountId: number | string;
  accountName: string;
  categoryId: number | string;
  categoryName: string;
  type: "INCOME" | "EXPENSE" | string;
  amount: number;
  description: string;
  merchant: string | null;
  transactionDate: string;
}

export interface TransactionInput {
  accountId: number | string;
  categoryId: number | string;
  type: "INCOME" | "EXPENSE";
  amount: number;
  description: string;
  merchant: string;
  transactionDate: string;
}

export interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

export interface SelectOption {
  id: number | string;
  name: string;
  type?: string;
}

export interface AccountInput {
  name: string;
  type: "CHECKING" | "SAVINGS" | "CASH" | "CREDIT_CARD" | "OTHER";
  currency: string;
}

export interface DashboardSummary {
  month: string;
  income: number;
  expense: number;
  balance: number;
}

export interface CategorySpend {
  categoryId: number | string;
  categoryName: string;
  amount: number;
}

export interface MonthlyTrend {
  month: string;
  income: number;
  expense: number;
}

export interface TopSpending {
  label: string;
  amount: number;
}

export interface BudgetProgress {
  budgetId: number | string;
  categoryId: number | string;
  categoryName: string;
  amount: number;
  spent: number;
  percentUsed: number;
  overBudget: boolean;
}

export interface AssistantResponse {
  answer: string;
  sql: string;
  columns: string[];
  rows: Array<Record<string, unknown> | unknown[]>;
  visualization?: unknown;
}
