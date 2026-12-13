CREATE TABLE query_audit
(
    id                 UUID        NOT NULL PRIMARY KEY,
    user_id            UUID        NOT NULL REFERENCES users (id),
    question           VARCHAR(2000) NOT NULL,
    generated_sql      TEXT,
    validation_result  VARCHAR(32) NOT NULL,
    latency_ms         BIGINT      NOT NULL CHECK (latency_ms >= 0),
    created_at         TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX query_audit_user_created_idx ON query_audit (user_id, created_at DESC);

GRANT USAGE ON SCHEMA public TO finsight_query_reader;
GRANT SELECT (id, account_id, category_id, transaction_type, amount, description, merchant, transaction_date, created_at)
    ON transactions TO finsight_query_reader;
GRANT SELECT (id, name, category_type, is_default, created_at)
    ON categories TO finsight_query_reader;
GRANT SELECT (id, name, account_type, currency, created_at)
    ON accounts TO finsight_query_reader;
GRANT SELECT (id, category_id, budget_year, budget_month, amount, created_at)
    ON budgets TO finsight_query_reader;

ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions FORCE ROW LEVEL SECURITY;
CREATE POLICY transactions_query_tenant_policy ON transactions
    FOR SELECT TO finsight_query_reader
    USING (user_id = NULLIF(current_setting('app.user_id', TRUE), '')::UUID);

ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories FORCE ROW LEVEL SECURITY;
CREATE POLICY categories_query_tenant_policy ON categories
    FOR SELECT TO finsight_query_reader
    USING (user_id = NULLIF(current_setting('app.user_id', TRUE), '')::UUID);

ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts FORCE ROW LEVEL SECURITY;
CREATE POLICY accounts_query_tenant_policy ON accounts
    FOR SELECT TO finsight_query_reader
    USING (user_id = NULLIF(current_setting('app.user_id', TRUE), '')::UUID);

ALTER TABLE budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE budgets FORCE ROW LEVEL SECURITY;
CREATE POLICY budgets_query_tenant_policy ON budgets
    FOR SELECT TO finsight_query_reader
    USING (user_id = NULLIF(current_setting('app.user_id', TRUE), '')::UUID);
