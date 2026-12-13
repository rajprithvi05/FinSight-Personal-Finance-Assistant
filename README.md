# FinSight

FinSight is a personal finance assistant for managing transactions, budgets, and monthly spending. Its AI assistant answers natural-language questions with data from the signed-in user's own finance records.

## Features

- JWT registration and login with BCrypt password hashing.
- User-scoped accounts, categories, transactions, and budgets.
- Paginated transaction history with date, category, type, and account filters.
- CSV import and export.
- Monthly dashboard with income/expense summaries, category spending, six-month trends, top spending, and budget progress.
- Gemini-backed natural-language questions with a safe, read-only SQL pipeline.

## Run with Docker Compose

Requirements: Docker Desktop with Compose.

1. Copy `.env.example` to `.env`. The included values are for local development only.
2. Set `JWT_SECRET` to a Base64-encoded key of at least 256 bits, set `AI_DB_PASSWORD`, and optionally set `GEMINI_API_KEY`. Generate a key in PowerShell with:

   ```powershell
   $bytes = New-Object byte[] 32
   [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
   [Convert]::ToBase64String($bytes)
   ```
3. Start the application from the repository root:

   ```sh
   docker compose up --build
   ```

4. Open the app at [http://localhost:3000](http://localhost:3000). The API and Swagger UI are available at [http://localhost:8080](http://localhost:8080) and [http://localhost:8080/swagger-ui.html](http://localhost:8080/swagger-ui.html).

The database health check and read-only query-role bootstrap run before the backend. Flyway manages schema migrations; Hibernate validates the schema. PostgreSQL data is stored in the `postgres_data` volume.

## Deploy free demo (Render + Neon)

The root `render.yaml` defines a free Render web service for the Spring Boot API and a free static site for React. Render assigns each service an HTTPS `onrender.com` address, so no purchased domain is required. The API uses Neon Postgres rather than Render's free Postgres: Render's free database expires after 30 days, while Neon has a permanent free tier with usage limits.

This is a demo setup, not production hosting. Render's free API service can spin down after 15 minutes without traffic and take about a minute to wake; free services also have monthly resource limits. Neon free usage/storage is limited. Check the current [Render free plan details](https://render.com/docs/free) and [Neon pricing](https://neon.com/pricing) before deployment.

### Setup

1. Create a **private** GitHub repository and push this project. The working folder needs Git history before Render can connect it; do not commit `.env` or any credentials.
2. Create a Neon project. In its SQL Editor, create the read-only login role before the first API deploy (replace the placeholder with a newly generated password and keep it private):

   ```sql
   CREATE ROLE finsight_query_reader LOGIN PASSWORD 'REPLACE_WITH_A_STRONG_RANDOM_PASSWORD'
     NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT NOREPLICATION NOBYPASSRLS;
   ```

   The Flyway migration grants this role limited column access and tenant-scoped row-level policies. Keep the role password for the `AI_DB_PASSWORD` setting.
3. In Render, create a Blueprint from the private repository and select the root `render.yaml`. Set the prompted API values from Neon:
   - `DB_URL`: JDBC URL for the Neon primary role, e.g. `jdbc:postgresql://<host>/<database>?sslmode=require`
   - `DB_USERNAME` and `DB_PASSWORD`: Neon primary role credentials
   - `AI_DB_URL`: JDBC URL for `finsight_query_reader` on the same Neon database
   - `AI_DB_PASSWORD`: the role password created in step 2
   - `GEMINI_API_KEY`: set privately in Render; leave empty to deploy without AI queries
   - `APP_CORS_ALLOWED_ORIGINS`: the exact HTTPS URL assigned to `finsight-ui` (no trailing slash)
   - `VITE_API_URL`: the exact HTTPS URL assigned to `finsight-api`
4. Wait for the API's `/api/health` check and the static-site build to pass. If either URL was not available at Blueprint creation, set it in that service's Render environment and redeploy. Flyway creates the app schema on first API startup.

Render generates `JWT_SECRET` automatically. Do not copy secrets into `render.yaml`, commit them, or paste them into chat. CORS is restricted to the explicitly configured frontend origin.

### Optional demo data

To seed a demo account on startup, set `DEMO_DATA_ENABLED=true` and provide a non-empty `DEMO_PASSWORD` in `.env`, then restart the stack. The seeder creates `DEMO_EMAIL` (default `demo@finsight.local`), default categories, two accounts, six months of sample transactions, and current-month budgets. It does nothing if that email already exists.

### Gemini configuration

Set `GEMINI_API_KEY` in `.env` to enable assistant queries. The default model is `gemini-3.5-flash-lite`; override it with `GEMINI_MODEL`. The key is read only from the environment and is never sent to the frontend. The rest of the app works without it.

## Run locally

Requirements: Java 21, Maven, Node.js 22, and PostgreSQL 16.

On Windows without Docker, FinSight can use a PostgreSQL 16 installation on D:. Start the local database:

```powershell
.\database\start-local-postgres.ps1
```

For the current D: setup, the PostgreSQL 16.16 binaries are under `D:\PostgreSQL\16\pgsql` and the database cluster is under `D:\PostgreSQL\data`. It runs as the current Windows user, bound to `127.0.0.1:5432`; it is not installed as a Windows service.

In the backend PowerShell terminal, load the variables (including the Gemini key) from the root `.env`, then start Spring Boot:

```powershell
. .\database\load-local-env.ps1
Set-Location .\backend
mvn spring-boot:run
```

If Maven is not on `PATH` but the D: workspace Maven tools are present, run:

```powershell
& 'D:\finance\.tools\apache-maven-3.9.9\bin\mvn.cmd' -B spring-boot:run
```

In another terminal, start the frontend:

```powershell
Set-Location D:\finance\frontend
npm ci
npm run dev -- --host 127.0.0.1
```

Open [http://127.0.0.1:5173](http://127.0.0.1:5173). Vite proxies `/api` requests to the backend at `http://localhost:8080`. To stop PostgreSQL, run `.\database\stop-local-postgres.ps1`; stop the backend and frontend with Ctrl+C in their terminals. To keep npm's cache on D: on Windows, set `npm_config_cache=D:\finance\.npm-cache` before installing.

## Test

```sh
cd backend
mvn test
```

```sh
cd frontend
npm ci
npm test
npm run build
```

The backend suite includes Testcontainers/PostgreSQL integration tests. They are skipped when Docker is unavailable; the unit tests remain runnable. GitHub Actions runs backend verification and frontend tests/build on pushes and pull requests.

## API overview

Except for registration and login, API endpoints require `Authorization: Bearer <accessToken>`.

| Area | Routes |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Accounts | `GET/POST /api/accounts`, `GET/PUT/DELETE /api/accounts/{id}` |
| Categories | `GET/POST /api/categories`, `GET/PUT/DELETE /api/categories/{id}` |
| Transactions | `GET/POST /api/transactions`, `GET/PUT/DELETE /api/transactions/{id}` |
| CSV | `GET /api/transactions/export`, `POST /api/transactions/import` (multipart field: `file`) |
| Budgets | `GET/POST /api/budgets`, `GET/PUT/DELETE /api/budgets/{id}` |
| Dashboard | `GET /api/dashboard/summary`, `/spending-by-category`, `/trend`, `/top-spending`, `/budgets` |
| Assistant | `POST /api/assistant/query` |
| Health | `GET /api/health` |

Transaction filters are `from`, `to`, `categoryId`, `accountId`, and `type`; pagination uses `page`, `size`, and `sort`. Budget and dashboard month filters use `YYYY-MM` or the matching year/month parameters.

CSV import expects these columns, in order: `transactionDate,type,amount,categoryId,accountId,merchant,description`. Dates use ISO `YYYY-MM-DD`; referenced account and category IDs must belong to the authenticated user. Files are limited to 5 MB and 1000 transactions per request. A batch is rejected as a whole if any row is invalid.

## AI query safety

The model is behind the `LlmClient` interface. Generated SQL is parsed with JSqlParser and restricted to a single allow-listed `SELECT`, table, column, and function set. Execution uses a separate PostgreSQL login with column-level grants, row-level tenant policies, a read-only transaction, a three-second timeout, and a forced 500-row cap. Audit rows store each question, generated SQL, validation outcome, and latency. Transaction descriptions and result rows are not sent back to the model as instructions.

See [docs/architecture.md](docs/architecture.md) for the architecture, schema, API details, and project layout.
