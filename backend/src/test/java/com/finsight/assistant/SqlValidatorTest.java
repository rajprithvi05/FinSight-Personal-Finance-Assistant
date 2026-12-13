package com.finsight.assistant;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SqlValidatorTest {

    private final SqlValidator validator = new SqlValidator();

    @Test
    void acceptsAllowListedSelectAndForcesAnOuterRowLimit() {
        ValidatedSql validated = validator.validate(
                "SELECT c.name, SUM(t.amount) AS spent " +
                        "FROM transactions t JOIN categories c ON c.id = t.category_id " +
                        "WHERE t.transaction_type = 'EXPENSE' GROUP BY c.name ORDER BY SUM(t.amount) DESC;"
        );

        assertThat(validated.originalSql()).endsWith("DESC");
        assertThat(validated.executableSql()).contains("LIMIT 500");
        assertThat(validated.executableSql()).startsWith("SELECT * FROM (");
    }

    @Test
    void rejectsMultipleStatementsAndNonSelectCommands() {
        assertThatThrownBy(() -> validator.validate("SELECT amount FROM transactions; DELETE FROM transactions"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate("DELETE FROM transactions"))
                .isInstanceOf(SqlValidationException.class);
    }

    @Test
    void rejectsUnexposedTablesColumnsAndWildcardSelections() {
        assertThatThrownBy(() -> validator.validate("SELECT email FROM users"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate("SELECT t.user_id FROM transactions t"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate("SELECT * FROM transactions"))
                .isInstanceOf(SqlValidationException.class);
    }

    @Test
    void rejectsCommentsSubqueriesAndUnsafeFunctions() {
        assertThatThrownBy(() -> validator.validate("SELECT amount FROM transactions -- explain"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate("SELECT (SELECT amount FROM transactions)"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate("SELECT pg_sleep(10) FROM transactions"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate("SELECT nextval('account_seq') FROM transactions"))
                .isInstanceOf(SqlValidationException.class);
        assertThatThrownBy(() -> validator.validate(
                "SELECT set_config('app.user_id', 'other-user', true) FROM transactions"
        )).isInstanceOf(SqlValidationException.class);
    }

    @Test
    void rejectsAmbiguousColumnsWhenTablesAreJoined() {
        assertThatThrownBy(() -> validator.validate(
                "SELECT id FROM transactions t JOIN categories c ON c.id = t.category_id"
        )).isInstanceOf(SqlValidationException.class);
    }
}
