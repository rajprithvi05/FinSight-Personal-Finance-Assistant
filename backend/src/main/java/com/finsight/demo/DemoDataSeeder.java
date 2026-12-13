package com.finsight.demo;

import com.finsight.account.Account;
import com.finsight.account.AccountRepository;
import com.finsight.account.AccountType;
import com.finsight.auth.AuthService;
import com.finsight.auth.RegisterRequest;
import com.finsight.budget.Budget;
import com.finsight.budget.BudgetRepository;
import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.transaction.Transaction;
import com.finsight.transaction.TransactionRepository;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

@Component
@ConditionalOnProperty(prefix = "app.demo-data", name = "enabled", havingValue = "true")
public class DemoDataSeeder implements ApplicationRunner {

    private final String email;
    private final String password;
    private final AuthService authService;
    private final UserRepository userRepository;
    private final AccountRepository accountRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final BudgetRepository budgetRepository;

    public DemoDataSeeder(
            @Value("${app.demo-data.email}") String email,
            @Value("${app.demo-data.password}") String password,
            AuthService authService,
            UserRepository userRepository,
            AccountRepository accountRepository,
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            BudgetRepository budgetRepository
    ) {
        this.email = email;
        this.password = password;
        this.authService = authService;
        this.userRepository = userRepository;
        this.accountRepository = accountRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.budgetRepository = budgetRepository;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments arguments) {
        if (userRepository.existsByEmailIgnoreCase(email)) {
            return;
        }
        if (password.isBlank()) {
            throw new IllegalStateException("DEMO_PASSWORD must be set when demo data is enabled");
        }

        var response = authService.register(new RegisterRequest(email, password));
        User user = userRepository.getReferenceById(response.user().id());
        Account checking = accountRepository.save(Account.create(
                user,
                "Everyday checking",
                AccountType.CHECKING,
                "USD"
        ));
        Account cash = accountRepository.save(Account.create(user, "Cash wallet", AccountType.CASH, "USD"));

        Map<String, Category> categories = categoryRepository
                .findAllByUser_IdOrderByTypeAscNameAsc(user.getId())
                .stream()
                .collect(Collectors.toMap(Category::getName, Function.identity()));
        Category salary = requireCategory(categories, "Salary");
        Category food = requireCategory(categories, "Food & Dining");
        Category transportation = requireCategory(categories, "Transportation");

        LocalDate currentMonth = LocalDate.now().withDayOfMonth(1);
        List<Transaction> transactions = new java.util.ArrayList<>();
        for (int monthsAgo = 5; monthsAgo >= 0; monthsAgo--) {
            LocalDate month = currentMonth.minusMonths(monthsAgo);
            transactions.add(Transaction.create(
                    user, checking, salary, TransactionType.INCOME,
                    new BigDecimal("5200.00"), "Monthly salary", "Acme", month
            ));
            transactions.add(Transaction.create(
                    user, checking, food, TransactionType.EXPENSE,
                    new BigDecimal("438.50"), "Groceries and meals", "Local market", month.plusDays(4)
            ));
            transactions.add(Transaction.create(
                    user, cash, transportation, TransactionType.EXPENSE,
                    new BigDecimal("84.00"), "Transit and rides", "City transit", month.plusDays(11)
            ));
        }
        transactionRepository.saveAll(transactions);

        budgetRepository.saveAll(List.of(
                Budget.create(user, food, currentMonth.getYear(), currentMonth.getMonthValue(),
                        new BigDecimal("600.00")),
                Budget.create(user, transportation, currentMonth.getYear(), currentMonth.getMonthValue(),
                        new BigDecimal("150.00"))
        ));
    }

    private Category requireCategory(Map<String, Category> categories, String name) {
        Category category = categories.get(name);
        if (category == null) {
            throw new IllegalStateException("Required default demo category is missing: " + name);
        }
        return category;
    }
}
