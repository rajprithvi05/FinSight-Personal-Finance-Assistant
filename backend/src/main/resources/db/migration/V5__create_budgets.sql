CREATE TABLE budgets
(
    id          UUID           NOT NULL PRIMARY KEY,
    user_id     UUID           NOT NULL REFERENCES users (id),
    category_id UUID           NOT NULL,
    budget_year INTEGER        NOT NULL CHECK (budget_year BETWEEN 1900 AND 9999),
    budget_month INTEGER       NOT NULL CHECK (budget_month BETWEEN 1 AND 12),
    amount      NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    created_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at  TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT budgets_category_user_fk
        FOREIGN KEY (category_id, user_id) REFERENCES categories (id, user_id),
    CONSTRAINT budgets_user_category_period_unique
        UNIQUE (user_id, category_id, budget_year, budget_month)
);

CREATE INDEX budgets_user_period_idx ON budgets (user_id, budget_year, budget_month);
