CREATE TABLE transactions
(
    id               UUID           NOT NULL PRIMARY KEY,
    user_id          UUID           NOT NULL REFERENCES users (id),
    account_id       UUID           NOT NULL,
    category_id      UUID           NOT NULL,
    transaction_type VARCHAR(20)    NOT NULL CHECK (transaction_type IN ('INCOME', 'EXPENSE')),
    amount           NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
    description      VARCHAR(500),
    merchant         VARCHAR(200),
    transaction_date DATE           NOT NULL,
    created_at       TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at       TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT transactions_account_user_fk
        FOREIGN KEY (account_id, user_id) REFERENCES accounts (id, user_id),
    CONSTRAINT transactions_category_user_fk
        FOREIGN KEY (category_id, user_id) REFERENCES categories (id, user_id)
);

CREATE INDEX transactions_user_date_idx ON transactions (user_id, transaction_date DESC);
CREATE INDEX transactions_user_category_date_idx ON transactions (user_id, category_id, transaction_date);
CREATE INDEX transactions_user_type_date_idx ON transactions (user_id, transaction_type, transaction_date);
