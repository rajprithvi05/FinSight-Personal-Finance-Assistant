import axios from "axios";
import type {
  AccountInput,
  AssistantResponse,
  AuthResponse,
  BudgetProgress,
  CategorySpend,
  DashboardSummary,
  MonthlyTrend,
  PageResponse,
  SelectOption,
  TopSpending,
  Transaction,
  TransactionInput,
} from "../types";

const TOKEN_KEY = "finsight.accessToken";
const TOKEN_TYPE_KEY = "finsight.tokenType";
const USER_KEY = "finsight.user";
const EXPIRES_AT_KEY = "finsight.expiresAt";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "/",
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `${localStorage.getItem(TOKEN_TYPE_KEY) || "Bearer"} ${token}`;
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      clearSession();
      if (window.location.pathname !== "/auth") {
        window.location.replace("/auth");
      }
    }
    return Promise.reject(error);
  },
);

export function persistSession(session: AuthResponse): void {
  localStorage.setItem(TOKEN_KEY, session.accessToken);
  localStorage.setItem(TOKEN_TYPE_KEY, session.tokenType || "Bearer");
  localStorage.setItem(USER_KEY, JSON.stringify(session.user));
  localStorage.setItem(EXPIRES_AT_KEY, String(Date.now() + session.expiresIn * 1000));
}

export function clearSession(): void {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(TOKEN_TYPE_KEY);
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(EXPIRES_AT_KEY);
}

export function readSession(): { accessToken: string; user: AuthResponse["user"] } | null {
  const accessToken = localStorage.getItem(TOKEN_KEY);
  const serializedUser = localStorage.getItem(USER_KEY);
  const expiresAt = Number(localStorage.getItem(EXPIRES_AT_KEY));
  if (!accessToken || !serializedUser || expiresAt <= 0 || Date.now() >= expiresAt) {
    clearSession();
    return null;
  }
  try {
    return { accessToken, user: JSON.parse(serializedUser) as AuthResponse["user"] };
  } catch {
    clearSession();
    return null;
  }
}

export const authApi = {
  login: async (email: string, password: string) =>
    (await api.post<AuthResponse>("/api/auth/login", { email, password })).data,
  register: async (email: string, password: string) =>
    (await api.post<AuthResponse>("/api/auth/register", { email, password })).data,
};

export const accountApi = {
  create: async (input: AccountInput) =>
    (await api.post<SelectOption>("/api/accounts", input)).data,
};

function normalizeOptions(data: unknown): SelectOption[] {
  const values = Array.isArray(data)
    ? data
    : typeof data === "object" && data !== null && "content" in data
      ? (data as { content: unknown }).content
      : [];
  if (!Array.isArray(values)) return [];
  return values.map((value) => {
    const option = value as Record<string, unknown>;
    return {
      id: (option.id ?? option.accountId ?? option.categoryId) as number | string,
      name: String(option.name ?? option.accountName ?? option.categoryName ?? "Unnamed"),
      type: typeof option.type === "string" ? option.type : undefined,
    };
  });
}

export const transactionApi = {
  options: async () => {
    const [accounts, categories] = await Promise.all([
      api.get("/api/accounts"),
      api.get("/api/categories"),
    ]);
    return { accounts: normalizeOptions(accounts.data), categories: normalizeOptions(categories.data) };
  },
  list: async (params: Record<string, string | number>) =>
    (await api.get<PageResponse<Transaction>>("/api/transactions", { params })).data,
  create: async (input: TransactionInput) =>
    (await api.post<Transaction>("/api/transactions", input)).data,
  update: async (id: number | string, input: TransactionInput) =>
    (await api.put<Transaction>(`/api/transactions/${id}`, input)).data,
  remove: async (id: number | string) => api.delete(`/api/transactions/${id}`),
  exportCsv: async () => (await api.get<Blob>("/api/transactions/export", { responseType: "blob" })).data,
  importCsv: async (file: File) => {
    const body = new FormData();
    body.append("file", file);
    return (await api.post<{ importedCount: number }>(
      "/api/transactions/import",
      body,
      { headers: { "Content-Type": "multipart/form-data" } },
    )).data;
  },
};

export const dashboardApi = {
  summary: async (month: string) =>
    (await api.get<DashboardSummary>("/api/dashboard/summary", { params: { month } })).data,
  spending: async (month: string) =>
    (await api.get<CategorySpend[]>("/api/dashboard/spending-by-category", { params: { month } })).data,
  trend: async () => (await api.get<MonthlyTrend[]>("/api/dashboard/trend")).data,
  topSpending: async (month: string) =>
    (await api.get<TopSpending[]>("/api/dashboard/top-spending", { params: { month } })).data,
  budgets: async (month: string) =>
    (await api.get<BudgetProgress[]>("/api/dashboard/budgets", { params: { month } })).data,
};

export const assistantApi = {
  query: async (question: string) =>
    (await api.post<AssistantResponse>("/api/assistant/query", { question })).data,
};
