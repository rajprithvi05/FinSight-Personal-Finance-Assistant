export interface SampleAccountSpending {
  account: string;
  amount: number;
  tone: "pink" | "blue" | "sky";
}

export interface SampleMonthlySpending {
  month: string;
  amount: number;
  tone: "pink" | "blue" | "lavender" | "hatched";
}

export interface DashboardMockData {
  accountSpending: SampleAccountSpending[];
  monthlySpending: SampleMonthlySpending[];
  netWorthEstimate: number;
  savingsGoalPercent: number;
  goalsHit: { complete: number; total: number };
  budgetsMet: { complete: number; total: number };
}

// TODO: Replace these preview values when per-account spending, savings goals,
// net worth, and a full-year spending endpoint are available.
export const dashboardMockData: DashboardMockData = {
  accountSpending: [
    { account: "HDFC Card", amount: 520, tone: "pink" },
    { account: "Daily account", amount: 440, tone: "blue" },
    { account: "Cash wallet", amount: 260, tone: "sky" },
  ],
  monthlySpending: [
    { month: "Jan", amount: 2100, tone: "pink" },
    { month: "Feb", amount: 3500, tone: "blue" },
    { month: "Mar", amount: 2800, tone: "hatched" },
    { month: "Apr", amount: 4900, tone: "lavender" },
    { month: "May", amount: 5100, tone: "pink" },
    { month: "Jun", amount: 3900, tone: "hatched" },
    { month: "Jul", amount: 6200, tone: "blue" },
    { month: "Aug", amount: 7200, tone: "lavender" },
    { month: "Sep", amount: 3600, tone: "hatched" },
    { month: "Oct", amount: 5800, tone: "pink" },
    { month: "Nov", amount: 1700, tone: "blue" },
    { month: "Dec", amount: 3000, tone: "hatched" },
  ],
  netWorthEstimate: 42860,
  savingsGoalPercent: 20,
  goalsHit: { complete: 3, total: 5 },
  budgetsMet: { complete: 8, total: 10 },
};
