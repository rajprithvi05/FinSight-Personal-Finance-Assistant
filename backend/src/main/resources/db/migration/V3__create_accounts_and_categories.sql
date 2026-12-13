CREATE TABLE accounts
(
    id           UUID         NOT NULL PRIMARY KEY,
    user_id      UUID         NOT NULL REFERENCES users (id),
    name         VARCHAR(100) NOT NULL,
    account_type VARCHAR(30)  NOT NULL CHECK (account_type IN ('CHECKING', 'SAVINGS', 'CASH', 'CREDIT_CARD', 'OTHER')),
    currency     VARCHAR(3)   NOT NULL CHECK (currency ~ '^[A-Z]{3}$'),
    created_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT accounts_id_user_id_unique UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX accounts_user_name_lower_idx ON accounts (user_id, LOWER(name));

CREATE TABLE categories
(
    id            UUID         NOT NULL PRIMARY KEY,
    user_id       UUID         NOT NULL REFERENCES users (id),
    name          VARCHAR(100) NOT NULL,
    category_type VARCHAR(20)  NOT NULL CHECK (category_type IN ('INCOME', 'EXPENSE')),
    is_default    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT categories_id_user_id_unique UNIQUE (id, user_id)
);

CREATE UNIQUE INDEX categories_user_name_type_lower_idx
    ON categories (user_id, LOWER(name), category_type);

INSERT INTO categories (id, user_id, name, category_type, is_default)
SELECT gen_random_uuid(), users.id, defaults.name, defaults.category_type, TRUE
FROM users
CROSS JOIN (
    VALUES
        ('Salary', 'INCOME'),
        ('Freelance', 'INCOME'),
        ('Investments', 'INCOME'),
        ('Other income', 'INCOME'),
        ('Food & Dining', 'EXPENSE'),
        ('Transportation', 'EXPENSE'),
        ('Housing', 'EXPENSE'),
        ('Utilities', 'EXPENSE'),
        ('Shopping', 'EXPENSE'),
        ('Health', 'EXPENSE'),
        ('Entertainment', 'EXPENSE'),
        ('Education', 'EXPENSE'),
        ('Travel', 'EXPENSE'),
        ('Other expense', 'EXPENSE')
) AS defaults(name, category_type);
