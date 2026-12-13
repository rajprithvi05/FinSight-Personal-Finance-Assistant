# FinSight architecture

## Component flow

```mermaid
flowchart LR
    Browser[React + Vite UI] -->|HTTPS / JSON / JWT| API[Spring Boot REST API]
    API --> Auth[Spring Security + JWT]
    API --> Services[Domain services]
    Services --> Repositories[Spring Data JPA]
    Repositories --> PostgreSQL[(PostgreSQL 16)]
    API --> Assistant[Assistant service]
    Assistant --> LlmClient[LlmClient interface]
    LlmClient --> Gemini[Gemini API]
    Assistant -->|Validated SELECT, read-only role| Reader[Read-only query executor]
    Reader --> PostgreSQL
    Flyway[Flyway migrations] --> PostgreSQL
```

The API derives tenant identity from the authenticated JWT principal. Domain repositories and service lookups scope access by `user_id`. The assistant uses a separate reader login: SQL parsing and allow-lists constrain query shape, while PostgreSQL row-level security binds each execution to the authenticated user inside a read-only transaction.

## Database schema

All identifiers are UUIDs; timestamps use `TIMESTAMPTZ`. Flyway migrations in `backend/src/main/resources/db/migration` own the schema.

| Table | Columns and constraints |
| --- | --- |
| `users` | `id`, case-insensitive unique `email`, `password_hash`, `created_at`, `updated_at` |
| `accounts` | `id`, `user_id`, `name`, `account_type`, `currency`, timestamps; unique `(id,user_id)` and `(user_id,lower(name))` |
| `categories` | `id`, `user_id`, `name`, `category_type`, `is_default`, `created_at`; unique `(id,user_id)` and `(user_id,lower(name),category_type)` |
| `transactions` | `id`, `user_id`, `account_id`, `category_id`, `transaction_type`, positive `amount`, optional `description` and `merchant`, `transaction_date`, timestamps; composite FKs ensure account/category ownership |
| `budgets` | `id`, `user_id`, `category_id`, `budget_year`, `budget_month`, positive `amount`, timestamps; composite category ownership FK and unique `(user_id,category_id,budget_year,budget_month)` |
| `query_audit` | `id`, `user_id`, `question`, `generated_sql`, `validation_result`, `latency_ms`, `created_at` |

Indexes support case-insensitive user/account/category uniqueness, transaction filtering by `(user_id,transaction_date)`, `(user_id,category_id,transaction_date)`, and `(user_id,transaction_type,transaction_date)`, budget period lookup, and per-user audit chronology.

## REST API

Authenticated routes use a bearer access token except for `/api/auth/register` and `/api/auth/login`.

| Resource | Endpoints |
| --- | --- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login` |
| Accounts | `GET /api/accounts`, `POST /api/accounts`, `GET/PUT/DELETE /api/accounts/{id}` |
| Categories | `GET /api/categories[?type=INCOME|EXPENSE]`, `POST /api/categories`, `GET/PUT/DELETE /api/categories/{id}` |
| Transactions | `GET /api/transactions` with `from`, `to`, `categoryId`, `accountId`, `type`, `page`, `size`, `sort`; create/read/update/delete at `/api/transactions` and `/api/transactions/{id}` |
| CSV | `GET /api/transactions/export`; `POST /api/transactions/import` with multipart field `file` |
| Budgets | `GET /api/budgets?year=YYYY&month=M`, `POST /api/budgets`, `GET/PUT/DELETE /api/budgets/{id}` |
| Dashboard | `GET /api/dashboard/summary`, `/spending-by-category`, `/trend`, `/top-spending`, `/budgets` (monthly routes accept `month=YYYY-MM`) |
| Assistant | `POST /api/assistant/query` with `{ "question": "..." }` |
| Health / docs | `GET /api/health`, Swagger UI at `/swagger-ui.html` |

## Text-to-SQL controls

1. The prompt contains only the exposed schema, examples, date, and user question; transaction descriptions are not included.
2. JSqlParser accepts exactly one `PlainSelect`; table, column, and function allow-lists reject unexposed schema, comments, subqueries, wildcard selection, sequence access, and unsafe clauses.
3. The SQL runs with a non-owner, non-superuser reader role that has only selected-column grants. Row-level policies read `app.user_id`, set transaction-locally from the verified principal ID.
4. The JDBC transaction is read-only, has a three-second statement timeout, and applies an outer `LIMIT 500`.
5. Answers are summarized from returned values with templates; returned data is not re-sent to the LLM. Every query attempt is recorded in `query_audit`.

## Project layout

```text
backend/                 Spring Boot API, migrations, and tests
frontend/                React + TypeScript UI, Vite, and frontend tests
database/                PostgreSQL role bootstrap
docs/                    Architecture and setup documentation
.github/workflows/       CI jobs
docker-compose.yml       PostgreSQL, backend, and frontend services
```
