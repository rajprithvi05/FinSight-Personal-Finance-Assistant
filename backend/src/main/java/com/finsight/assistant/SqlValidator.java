package com.finsight.assistant;

import net.sf.jsqlparser.JSQLParserException;
import net.sf.jsqlparser.expression.Expression;
import net.sf.jsqlparser.expression.ExpressionVisitorAdapter;
import net.sf.jsqlparser.expression.Function;
import net.sf.jsqlparser.expression.JdbcParameter;
import net.sf.jsqlparser.expression.NextValExpression;
import net.sf.jsqlparser.expression.UserVariable;
import net.sf.jsqlparser.expression.VariableAssignment;
import net.sf.jsqlparser.schema.Column;
import net.sf.jsqlparser.schema.Table;
import net.sf.jsqlparser.statement.Statements;
import net.sf.jsqlparser.statement.select.AllColumns;
import net.sf.jsqlparser.statement.select.AllTableColumns;
import net.sf.jsqlparser.statement.select.FromItem;
import net.sf.jsqlparser.statement.select.Join;
import net.sf.jsqlparser.statement.select.OrderByElement;
import net.sf.jsqlparser.statement.select.PlainSelect;
import net.sf.jsqlparser.statement.select.SelectItem;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Component
public class SqlValidator {

    private static final int MAX_SQL_LENGTH = 10_000;
    private static final int MAX_ROWS = 500;
    private static final Pattern COMMENT_MARKER = Pattern.compile("/\\*|\\*/|--|#");
    private static final Pattern SELECT_KEYWORD = Pattern.compile("(?i)\\bselect\\b");
    private static final Pattern UNSAFE_CLAUSE =
            Pattern.compile("(?i)\\binto\\b|\\bfor\\s+(update|share|no\\s+key\\s+update|key\\s+share)\\b");
    private static final Set<String> ALLOWED_FUNCTIONS = Set.of(
            "SUM", "COUNT", "AVG", "MIN", "MAX", "COALESCE", "NULLIF", "LOWER", "UPPER",
            "TRIM", "ROUND", "ABS", "DATE_TRUNC", "EXTRACT"
    );
    private static final Map<String, Set<String>> ALLOWED_COLUMNS = Map.of(
            "transactions", Set.of(
                    "id", "account_id", "category_id", "transaction_type", "amount", "description",
                    "merchant", "transaction_date", "created_at"
            ),
            "categories", Set.of("id", "name", "category_type", "is_default", "created_at"),
            "accounts", Set.of("id", "name", "account_type", "currency", "created_at"),
            "budgets", Set.of("id", "category_id", "budget_year", "budget_month", "amount", "created_at")
    );

    public ValidatedSql validate(String candidate) {
        if (candidate == null || candidate.isBlank() || candidate.length() > MAX_SQL_LENGTH) {
            throw new SqlValidationException("Query is empty or too large");
        }
        String sql = candidate.strip();
        if (COMMENT_MARKER.matcher(sql).find()) {
            throw new SqlValidationException("SQL comments are not allowed");
        }
        if (UNSAFE_CLAUSE.matcher(sql).find()) {
            throw new SqlValidationException("This SQL clause is not allowed");
        }
        if (countMatches(SELECT_KEYWORD, sql) != 1) {
            throw new SqlValidationException("Exactly one simple SELECT statement is allowed");
        }

        Statements statements;
        try {
            statements = net.sf.jsqlparser.parser.CCJSqlParserUtil.parseStatements(sql);
        } catch (JSQLParserException exception) {
            throw new SqlValidationException("SQL could not be parsed", exception);
        }
        if (statements == null || statements.size() != 1
                || !(statements.get(0) instanceof PlainSelect select)) {
            throw new SqlValidationException("Exactly one simple SELECT statement is allowed");
        }

        Map<String, String> tableAliases = new HashMap<>();
        List<String> tableNames = new ArrayList<>();
        registerTable(select.getFromItem(), tableAliases, tableNames);
        List<Join> joins = select.getJoins();
        if (joins != null) {
            for (Join join : joins) {
                if (join.getOnExpression() == null) {
                    throw new SqlValidationException("Every JOIN must have an ON condition");
                }
                registerTable(join.getRightItem(), tableAliases, tableNames);
                inspect(join.getOnExpression(), tableAliases, tableNames);
            }
        }

        for (SelectItem<?> item : select.getSelectItems()) {
            Expression expression = item.getExpression();
            if (expression instanceof AllColumns || expression instanceof AllTableColumns) {
                throw new SqlValidationException("Wildcard column selection is not allowed");
            }
            inspect(expression, tableAliases, tableNames);
        }
        inspect(select.getWhere(), tableAliases, tableNames);
        inspect(select.getHaving(), tableAliases, tableNames);
        if (select.getGroupBy() != null && select.getGroupBy().getGroupByExpressionList() != null) {
            for (Object groupExpression : select.getGroupBy().getGroupByExpressionList().getExpressions()) {
                if (!(groupExpression instanceof Expression expression)) {
                    throw new SqlValidationException("Unsupported GROUP BY expression");
                }
                inspect(expression, tableAliases, tableNames);
            }
        }
        if (select.getOrderByElements() != null) {
            for (OrderByElement orderByElement : select.getOrderByElements()) {
                inspect(orderByElement.getExpression(), tableAliases, tableNames);
            }
        }

        String normalized = sql.endsWith(";") ? sql.substring(0, sql.length() - 1).stripTrailing() : sql;
        return new ValidatedSql(
                normalized,
                "SELECT * FROM (" + normalized + ") AS finsight_query_result LIMIT " + MAX_ROWS
        );
    }

    private void registerTable(FromItem fromItem, Map<String, String> aliases, List<String> tableNames) {
        if (!(fromItem instanceof Table table)) {
            throw new SqlValidationException("Only allow-listed tables can be queried directly");
        }
        String schema = table.getSchemaName();
        if (schema != null && !schema.isBlank() && !"public".equalsIgnoreCase(schema)) {
            throw new SqlValidationException("Only tables in the public schema are allowed");
        }
        String tableName = normalize(table.getName());
        if (!ALLOWED_COLUMNS.containsKey(tableName)) {
            throw new SqlValidationException("Table is not available to the assistant");
        }
        String referenceName = table.getAlias() == null
                ? tableName
                : normalize(table.getAlias().getName());
        if (aliases.putIfAbsent(referenceName, tableName) != null) {
            throw new SqlValidationException("Duplicate table alias");
        }
        tableNames.add(tableName);
    }

    private void inspect(Expression expression, Map<String, String> aliases, List<String> tableNames) {
        if (expression == null) {
            return;
        }
        expression.accept(new ExpressionVisitorAdapter() {
            @Override
            public void visit(Column column) {
                validateColumn(column, aliases, tableNames);
            }

            @Override
            public void visit(Function function) {
                if (function.getName() == null
                        || !ALLOWED_FUNCTIONS.contains(normalize(function.getName()).toUpperCase(Locale.ROOT))) {
                    throw new SqlValidationException("SQL function is not allowed");
                }
                super.visit(function);
            }

            @Override
            public void visit(NextValExpression expression) {
                throw new SqlValidationException("Sequence access is not allowed");
            }

            @Override
            public void visit(VariableAssignment expression) {
                throw new SqlValidationException("Variable assignment is not allowed");
            }

            @Override
            public void visit(UserVariable expression) {
                throw new SqlValidationException("Variables are not allowed");
            }

            @Override
            public void visit(JdbcParameter parameter) {
                throw new SqlValidationException("SQL parameters are not supported");
            }
        });
    }

    private void validateColumn(Column column, Map<String, String> aliases, List<String> tableNames) {
        String columnName = normalize(column.getColumnName());
        if ("*".equals(columnName)) {
            throw new SqlValidationException("Wildcard column selection is not allowed");
        }

        String qualifier = column.getTable() == null ? "" : normalize(column.getTable().getName());
        if (!qualifier.isBlank()) {
            String tableName = aliases.get(qualifier);
            if (tableName == null || !ALLOWED_COLUMNS.get(tableName).contains(columnName)) {
                throw new SqlValidationException("Column is not available to the assistant");
            }
            return;
        }

        long matches = tableNames.stream()
                .distinct()
                .filter(table -> ALLOWED_COLUMNS.get(table).contains(columnName))
                .count();
        if (matches != 1) {
            throw new SqlValidationException("Column must be allowed and unambiguous");
        }
    }

    private String normalize(String identifier) {
        return identifier.replace("\"", "")
                .replace("`", "")
                .replace("[", "")
                .replace("]", "")
                .toLowerCase(Locale.ROOT);
    }

    private int countMatches(Pattern pattern, String value) {
        var matcher = pattern.matcher(value);
        int count = 0;
        while (matcher.find()) {
            count++;
        }
        return count;
    }
}
