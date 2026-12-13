package com.finsight.budget;

import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.user.User;
import com.finsight.user.UserRepository;
import com.finsight.transaction.TransactionRepository;
import com.finsight.api.InvalidRequestException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BudgetServiceTest {

    @Mock
    private BudgetRepository budgetRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private BudgetService budgetService;

    @Test
    void calculatesProgressAndOverBudgetFlag() {
        User user = User.create("user@example.com", "hash");
        UUID userId = user.getId();
        Category category = Category.create(user, "Dining", TransactionType.EXPENSE, false);
        Budget budget = Budget.create(user, category, 2026, 1, new BigDecimal("100.00"));
        when(budgetRepository.findAllByUser_IdAndYearAndMonthOrderByCategory_NameAsc(userId, 2026, 1))
                .thenReturn(List.of(budget));
        when(transactionRepository.sumExpensesByUserAndCategoryAndDateRange(
                userId,
                category.getId(),
                YearMonth.of(2026, 1).atDay(1),
                YearMonth.of(2026, 1).atEndOfMonth()
        )).thenReturn(new BigDecimal("125.00"));

        List<BudgetResponse> response = budgetService.list(userId, YearMonth.of(2026, 1));

        assertThat(response).hasSize(1);
        assertThat(response.get(0).spent()).isEqualByComparingTo("125.00");
        assertThat(response.get(0).percentUsed()).isEqualByComparingTo("125.00");
        assertThat(response.get(0).overBudget()).isTrue();
    }

    @Test
    void onlyAllowsExpenseCategoriesForBudgets() {
        UUID userId = UUID.randomUUID();
        UUID categoryId = UUID.randomUUID();
        Category incomeCategory = Category.create(
                User.create("user@example.com", "hash"),
                "Salary",
                TransactionType.INCOME,
                false
        );
        when(categoryRepository.findByIdAndUser_Id(categoryId, userId)).thenReturn(Optional.of(incomeCategory));

        assertThatThrownBy(() -> budgetService.create(
                userId,
                new BudgetRequest(categoryId, 2026, 1, new BigDecimal("100.00"))
        )).isInstanceOf(InvalidRequestException.class);
    }
}
