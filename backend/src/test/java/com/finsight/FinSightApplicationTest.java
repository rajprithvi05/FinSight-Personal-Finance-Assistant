package com.finsight;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.finsight.account.AccountResponse;
import com.finsight.budget.BudgetResponse;
import com.finsight.category.CategoryResponse;
import com.finsight.transaction.TransactionResponse;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.assertj.core.api.Assertions.assertThat;

@Testcontainers(disabledWithoutDocker = true)
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class FinSightApplicationTest {

    @Container
    private static final PostgreSQLContainer<?> POSTGRES =
            new PostgreSQLContainer<>("postgres:16-alpine")
                    .withInitScript("create-query-role.sql");

    @Autowired
    private TestRestTemplate restTemplate;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ObjectMapper objectMapper;

    @DynamicPropertySource
    static void configureDatabase(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("app.query.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("app.query.datasource.username", () -> "finsight_query_reader");
        registry.add("app.query.datasource.password", () -> "test-query-reader-password");
        registry.add(
                "app.jwt.secret",
                () -> "Zmluc2lnaHQtaW50ZWdyYXRpb24tdGVzdC1zZWNyZXQta2V5LTIwMjY="
        );
    }

    @Test
    void startsWithMigratedDatabaseAndReportsHealthy() {
        Integer usersTableCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM information_schema.tables " +
                        "WHERE table_schema = 'public' AND table_name = 'users'",
                Integer.class
        );

        var response = restTemplate.getForEntity("/api/health", String.class);

        assertThat(usersTableCount).isEqualTo(1);
        assertThat(response.getStatusCode().is2xxSuccessful()).isTrue();
        assertThat(response.getBody()).contains("\"status\":\"UP\"");
    }

    @Test
    void registrationHashesPasswordAndIssuesUsableAccessToken() {
        String email = "auth-" + java.util.UUID.randomUUID() + "@example.com";
        String password = "StrongPass123!";
        var registerResponse = restTemplate.postForEntity(
                "/api/auth/register",
                java.util.Map.of("email", email, "password", password),
                com.finsight.auth.AuthResponse.class
        );

        assertThat(registerResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(registerResponse.getBody()).isNotNull();
        assertThat(registerResponse.getBody().accessToken()).isNotBlank();
        String passwordHash = jdbcTemplate.queryForObject(
                "SELECT password_hash FROM users WHERE email = ?",
                String.class,
                email
        );
        assertThat(passwordHash).isNotEqualTo(password);
        assertThat(new BCryptPasswordEncoder().matches(password, passwordHash)).isTrue();

        var unauthorizedResponse = restTemplate.getForEntity("/api/protected-test", String.class);
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(registerResponse.getBody().accessToken());
        var protectedResponse = restTemplate.exchange(
                "/api/protected-test",
                HttpMethod.GET,
                new HttpEntity<>(headers),
                String.class
        );
        assertThat(unauthorizedResponse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
        assertThat(protectedResponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void loginRejectsWrongPasswordAndDuplicateRegistrationIsConflict() {
        String email = "duplicate-" + java.util.UUID.randomUUID() + "@example.com";
        restTemplate.postForEntity(
                "/api/auth/register",
                java.util.Map.of("email", email, "password", "StrongPass123!"),
                com.finsight.auth.AuthResponse.class
        );

        var duplicateResponse = restTemplate.postForEntity(
                "/api/auth/register",
                java.util.Map.of("email", email.toUpperCase(java.util.Locale.ROOT), "password", "StrongPass123!"),
                String.class
        );
        var validLoginResponse = restTemplate.postForEntity(
                "/api/auth/login",
                java.util.Map.of("email", email, "password", "StrongPass123!"),
                com.finsight.auth.AuthResponse.class
        );
        var invalidLoginResponse = restTemplate.postForEntity(
                "/api/auth/login",
                java.util.Map.of("email", email, "password", "WrongPass123!"),
                String.class
        );

        assertThat(duplicateResponse.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(validLoginResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(validLoginResponse.getBody()).isNotNull();
        assertThat(validLoginResponse.getBody().accessToken()).isNotBlank();
        assertThat(invalidLoginResponse.getStatusCode()).isEqualTo(HttpStatus.UNAUTHORIZED);
    }

    @Test
    void accountCategoryAndTransactionEndpointsAreScopedToTheAuthenticatedUser() throws Exception {
        String ownerToken = registerAndGetToken("ledger-owner-" + java.util.UUID.randomUUID() + "@example.com");
        String otherToken = registerAndGetToken("ledger-other-" + java.util.UUID.randomUUID() + "@example.com");
        HttpHeaders ownerHeaders = bearerHeaders(ownerToken);

        var defaultsResponse = restTemplate.exchange(
                "/api/categories",
                HttpMethod.GET,
                new HttpEntity<>(ownerHeaders),
                CategoryResponse[].class
        );
        assertThat(defaultsResponse.getBody()).hasSize(14);

        var accountResponse = restTemplate.exchange(
                "/api/accounts",
                HttpMethod.POST,
                new HttpEntity<>(
                        java.util.Map.of("name", "Everyday", "type", "CHECKING", "currency", "USD"),
                        ownerHeaders
                ),
                AccountResponse.class
        );
        assertThat(accountResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        AccountResponse account = accountResponse.getBody();
        assertThat(account).isNotNull();

        var categoryResponse = restTemplate.exchange(
                "/api/categories",
                HttpMethod.POST,
                new HttpEntity<>(
                        java.util.Map.of("name", "Groceries", "type", "EXPENSE"),
                        ownerHeaders
                ),
                CategoryResponse.class
        );
        assertThat(categoryResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        CategoryResponse category = categoryResponse.getBody();
        assertThat(category).isNotNull();
        assertThat(category.defaultCategory()).isFalse();

        java.time.LocalDate transactionDate = java.time.LocalDate.now();
        var transactionResponse = restTemplate.exchange(
                "/api/transactions",
                HttpMethod.POST,
                new HttpEntity<>(
                        java.util.Map.of(
                                "accountId", account.id(),
                                "categoryId", category.id(),
                                "type", "EXPENSE",
                                "amount", new java.math.BigDecimal("42.50"),
                                "description", "Weekly groceries",
                                "merchant", "Market",
                                "transactionDate", transactionDate
                        ),
                        ownerHeaders
                ),
                TransactionResponse.class
        );
        assertThat(transactionResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        TransactionResponse transaction = transactionResponse.getBody();
        assertThat(transaction).isNotNull();

        var filteredResponse = restTemplate.exchange(
                "/api/transactions?from=" + transactionDate
                        + "&to=" + transactionDate
                        + "&categoryId=" + category.id()
                        + "&type=EXPENSE&page=0&size=10&sort=transactionDate,desc",
                HttpMethod.GET,
                new HttpEntity<>(ownerHeaders),
                String.class
        );
        JsonNode filteredPage = objectMapper.readTree(filteredResponse.getBody());
        assertThat(filteredPage.path("totalElements").asInt()).isEqualTo(1);
        assertThat(filteredPage.path("content").get(0).path("id").asText())
                .isEqualTo(transaction.id().toString());

        HttpHeaders otherHeaders = bearerHeaders(otherToken);
        var otherUserTransaction = restTemplate.exchange(
                "/api/transactions/" + transaction.id(),
                HttpMethod.GET,
                new HttpEntity<>(otherHeaders),
                String.class
        );
        var otherUserAccount = restTemplate.exchange(
                "/api/accounts/" + account.id(),
                HttpMethod.GET,
                new HttpEntity<>(otherHeaders),
                String.class
        );
        var otherUserCategory = restTemplate.exchange(
                "/api/categories/" + category.id(),
                HttpMethod.GET,
                new HttpEntity<>(otherHeaders),
                String.class
        );

        assertThat(otherUserTransaction.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(otherUserAccount.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(otherUserCategory.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
    }

    @Test
    void budgetsAndDashboardAggregateOnlyTheCurrentUsersTransactions() throws Exception {
        String token = registerAndGetToken("dashboard-" + java.util.UUID.randomUUID() + "@example.com");
        HttpHeaders headers = bearerHeaders(token);
        int year = java.time.YearMonth.now().getYear();
        int month = java.time.YearMonth.now().getMonthValue();

        var categoriesResponse = restTemplate.exchange(
                "/api/categories",
                HttpMethod.GET,
                new HttpEntity<>(headers),
                CategoryResponse[].class
        );
        CategoryResponse[] categories = categoriesResponse.getBody();
        assertThat(categories).isNotNull();
        CategoryResponse expenseCategory = java.util.Arrays.stream(categories)
                .filter(category -> category.type() == com.finsight.common.TransactionType.EXPENSE)
                .findFirst()
                .orElseThrow();
        CategoryResponse incomeCategory = java.util.Arrays.stream(categories)
                .filter(category -> category.type() == com.finsight.common.TransactionType.INCOME)
                .findFirst()
                .orElseThrow();

        var accountResponse = restTemplate.exchange(
                "/api/accounts",
                HttpMethod.POST,
                new HttpEntity<>(
                        java.util.Map.of("name", "Dashboard account", "type", "CHECKING", "currency", "USD"),
                        headers
                ),
                AccountResponse.class
        );
        AccountResponse account = accountResponse.getBody();
        assertThat(account).isNotNull();

        var budgetResponse = restTemplate.exchange(
                "/api/budgets",
                HttpMethod.POST,
                new HttpEntity<>(
                        java.util.Map.of(
                                "categoryId", expenseCategory.id(),
                                "year", year,
                                "month", month,
                                "amount", new java.math.BigDecimal("10.00")
                        ),
                        headers
                ),
                BudgetResponse.class
        );
        assertThat(budgetResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);

        createDashboardTransaction(headers, account, expenseCategory, "EXPENSE", "12.50", "Cafe");
        createDashboardTransaction(headers, account, incomeCategory, "INCOME", "100.00", "Employer");

        var summaryResponse = restTemplate.exchange(
                "/api/dashboard/summary?month=" + year + "-" + String.format("%02d", month),
                HttpMethod.GET,
                new HttpEntity<>(headers),
                String.class
        );
        JsonNode summary = objectMapper.readTree(summaryResponse.getBody());
        assertThat(summary.path("income").decimalValue()).isEqualByComparingTo("100.00");
        assertThat(summary.path("expense").decimalValue()).isEqualByComparingTo("12.50");

        var progressResponse = restTemplate.exchange(
                "/api/dashboard/budgets?month=" + year + "-" + String.format("%02d", month),
                HttpMethod.GET,
                new HttpEntity<>(headers),
                BudgetResponse[].class
        );
        assertThat(progressResponse.getBody()).hasSize(1);
        assertThat(progressResponse.getBody()[0].percentUsed()).isEqualByComparingTo("125.00");
        assertThat(progressResponse.getBody()[0].overBudget()).isTrue();

        var trendResponse = restTemplate.exchange(
                "/api/dashboard/trend",
                HttpMethod.GET,
                new HttpEntity<>(headers),
                String.class
        );
        assertThat(objectMapper.readTree(trendResponse.getBody()).size()).isEqualTo(6);
    }

    private void createDashboardTransaction(
            HttpHeaders headers,
            AccountResponse account,
            CategoryResponse category,
            String type,
            String amount,
            String merchant
    ) {
        var response = restTemplate.exchange(
                "/api/transactions",
                HttpMethod.POST,
                new HttpEntity<>(
                        java.util.Map.of(
                                "accountId", account.id(),
                                "categoryId", category.id(),
                                "type", type,
                                "amount", new java.math.BigDecimal(amount),
                                "merchant", merchant,
                                "transactionDate", java.time.LocalDate.now()
                        ),
                        headers
                ),
                TransactionResponse.class
        );
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
    }

    private String registerAndGetToken(String email) {
        var response = restTemplate.postForEntity(
                "/api/auth/register",
                java.util.Map.of("email", email, "password", "StrongPass123!"),
                com.finsight.auth.AuthResponse.class
        );
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(response.getBody()).isNotNull();
        return response.getBody().accessToken();
    }

    private HttpHeaders bearerHeaders(String token) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        return headers;
    }
}
