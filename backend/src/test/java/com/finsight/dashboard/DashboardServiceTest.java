package com.finsight.dashboard;

import com.finsight.budget.BudgetService;
import com.finsight.common.TransactionType;
import com.finsight.transaction.TransactionRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.YearMonth;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {

    @Mock
    private TransactionRepository transactionRepository;

    @Mock
    private BudgetService budgetService;

    @InjectMocks
    private DashboardService dashboardService;

    @Test
    void monthlySummaryReturnsTenantTotalsAndNetBalance() {
        UUID userId = UUID.randomUUID();
        YearMonth month = YearMonth.of(2026, 3);
        when(transactionRepository.sumAmountByUserAndTypeAndDateRange(
                userId,
                TransactionType.INCOME,
                month.atDay(1),
                month.atEndOfMonth()
        )).thenReturn(new BigDecimal("5000.00"));
        when(transactionRepository.sumAmountByUserAndTypeAndDateRange(
                userId,
                TransactionType.EXPENSE,
                month.atDay(1),
                month.atEndOfMonth()
        )).thenReturn(new BigDecimal("3200.00"));

        MonthlySummary summary = dashboardService.summary(userId, month);

        assertThat(summary.month()).isEqualTo(month);
        assertThat(summary.income()).isEqualByComparingTo("5000.00");
        assertThat(summary.expense()).isEqualByComparingTo("3200.00");
        assertThat(summary.balance()).isEqualByComparingTo("1800.00");
    }
}
