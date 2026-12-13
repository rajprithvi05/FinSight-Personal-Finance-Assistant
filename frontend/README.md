# FinSight frontend

React, TypeScript, and Vite single-page app for FinSight.

## Run locally

```powershell
Set-Location D:\finance\frontend
$env:npm_config_cache = 'D:\finance\.npm-cache'
npm install
Copy-Item .env.example .env
npm run dev
```

Set `VITE_API_URL` in `.env` to the backend origin (defaults to `http://localhost:8080`). The client stores the access token and user returned by `/api/auth/login` or `/api/auth/register` in browser local storage and sends it as a bearer token.

## Validate

```powershell
npm test
npm run build
```

The app expects dashboard responses from `/api/dashboard/*`, paged transactions from `/api/transactions`, account and category options from `/api/accounts` and `/api/categories`, and natural-language queries from `/api/assistant/query`. Transaction writes use `POST /api/transactions`, `PUT /api/transactions/{id}`, and `DELETE /api/transactions/{id}`.

## Dashboard design system

The dashboard uses design tokens in `src/styles/tokens.css`, mapped into Tailwind in `tailwind.config.js`: a pale blue-grey gradient page, white rounded cards, charcoal text, blue `#1677FF` accents, green/red deltas, and pastel chart colors. The class-based dark theme swaps the page and card surfaces while preserving the same semantic tokens.

Reusable dashboard APIs live in `src/components/dashboard/`:

- `DashboardCard` provides a titled card, optional actions, and a working expand-to-dialog control.
- `KpiNumber`, `DeltaBadge`, `PillSelect`, `IconButton`, and `SegmentedProgress` provide shared metric and control styling.
- `DashboardLayout`, `TopNav`, `Sidebar`, and `DashboardGrid` provide the responsive shell and bento layout.
- `MonthlySpendingCard`, `SavingsGoalsCard`, `NetWorthCashFlowCard`, and `SpendingTrendsCard` compose the dashboard views.

Dashboard summary, category spending, budgets, top spending, and six-month trends continue to use the existing `/api/dashboard/*` endpoints. `src/mocks/dashboard.ts` contains clearly labeled sample previews for account-level spend, goals, net-worth estimate, and months not returned by the trend endpoint; replace those previews when corresponding APIs are available.
