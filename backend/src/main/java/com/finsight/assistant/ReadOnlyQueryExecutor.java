package com.finsight.assistant;

import org.springframework.jdbc.datasource.DriverManagerDataSource;
import org.springframework.stereotype.Component;

import javax.sql.DataSource;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.ResultSetMetaData;
import java.sql.SQLException;
import java.sql.Statement;
import java.sql.Timestamp;
import java.util.ArrayList;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Component
public class ReadOnlyQueryExecutor {

    private static final int MAX_ROWS = 500;
    private static final int QUERY_TIMEOUT_SECONDS = 3;

    private final DataSource dataSource;

    public ReadOnlyQueryExecutor(QueryDatabaseProperties properties) {
        DriverManagerDataSource source = new DriverManagerDataSource();
        source.setDriverClassName("org.postgresql.Driver");
        source.setUrl(properties.url());
        source.setUsername(properties.username());
        source.setPassword(properties.password());
        this.dataSource = source;
    }

    public QueryResult execute(UUID userId, String sql) {
        try (Connection connection = dataSource.getConnection()) {
            connection.setReadOnly(true);
            connection.setAutoCommit(false);
            try (Statement setup = connection.createStatement()) {
                setup.execute("SET TRANSACTION READ ONLY");
                setup.execute("SET LOCAL statement_timeout = '3000ms'");
            }
            try (var userContext = connection.prepareStatement("SELECT set_config('app.user_id', ?, true)")) {
                userContext.setString(1, userId.toString());
                userContext.execute();
            }

            QueryResult result;
            try (Statement statement = connection.createStatement()) {
                statement.setQueryTimeout(QUERY_TIMEOUT_SECONDS);
                statement.setMaxRows(MAX_ROWS);
                try (ResultSet resultSet = statement.executeQuery(sql)) {
                    result = readResult(resultSet);
                }
            }
            connection.commit();
            return result;
        } catch (SQLException exception) {
            throw new QueryExecutionException("The read-only query could not be completed", exception);
        }
    }

    private QueryResult readResult(ResultSet resultSet) throws SQLException {
        ResultSetMetaData metadata = resultSet.getMetaData();
        int columnCount = metadata.getColumnCount();
        List<String> columns = new ArrayList<>(columnCount);
        for (int index = 1; index <= columnCount; index++) {
            columns.add(metadata.getColumnLabel(index));
        }

        List<List<Object>> rows = new ArrayList<>();
        while (resultSet.next() && rows.size() < MAX_ROWS) {
            List<Object> row = new ArrayList<>(columnCount);
            for (int index = 1; index <= columnCount; index++) {
                row.add(toJsonValue(resultSet.getObject(index)));
            }
            rows.add(row);
        }
        return new QueryResult(List.copyOf(columns), rows.stream().map(List::copyOf).toList());
    }

    private Object toJsonValue(Object value) {
        if (value instanceof java.sql.Date date) {
            return date.toLocalDate().toString();
        }
        if (value instanceof Timestamp timestamp) {
            return timestamp.toInstant().toString();
        }
        if (value instanceof UUID uuid) {
            return uuid.toString();
        }
        if (value instanceof byte[] bytes) {
            return Base64.getEncoder().encodeToString(bytes);
        }
        if (value instanceof java.time.temporal.TemporalAccessor temporal) {
            return temporal.toString();
        }
        return value;
    }
}
