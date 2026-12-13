package com.finsight.dashboard;

import com.finsight.budget.BudgetResponse;
import com.finsight.budget.BudgetService;
import com.finsight.common.TransactionType;
import com.finsight.transaction.CategorySpendingProjection;
import com.finsight.transaction.TopSpendingProjection;
import com.finsight.transaction.TransactionRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

@Service
public class DashboardService {

    private final TransactionRepository transactionRepository;
    private final BudgetService budgetService;

    public DashboardService(TransactionRepository transactionRepository, BudgetService budgetService) {
        this.transactionRepository = transactionRepository;
        this.budgetService = budgetService;
    }

    @Transactional(readOnly = true)
    public MonthlySummary summary(UUID userId, YearMonth month) {
        MonthTotals totals = totals(userId, month);
        return new MonthlySummary(
                month,
                totals.income(),
                totals.expense(),
                totals.income().subtract(totals.expense())
        );
    }

    @Transactional(readOnly = true)
    public List<CategorySpendingItem> spendingByCategory(UUID userId, YearMonth month) {
        return transactionRepository.findCategorySpending(userId, month.atDay(1), month.atEndOfMonth())
                .stream()
                .map(this::toCategorySpendingItem)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TrendItem> trend(UUID userId) {
        YearMonth currentMonth = YearMonth.now();
        return java.util.stream.IntStream.range(0, 6)
                .mapToObj(offset -> currentMonth.minusMonths(5L - offset))
                .map(month -> {
                    MonthTotals totals = totals(userId, month);
                    return new TrendItem(month.toString(), totals.income(), totals.expense());
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<TopSpendingItem> topSpending(UUID userId, YearMonth month) {
        return transactionRepository.findTopSpending(
                        userId,
                        month.atDay(1),
                        month.atEndOfMonth(),
                        PageRequest.of(0, 5)
                )
                .stream()
                .map(this::toTopSpendingItem)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> budgetProgress(UUID userId, YearMonth month) {
        return budgetService.list(userId, month);
    }

    private MonthTotals totals(UUID userId, YearMonth month) {
        LocalDate from = month.atDay(1);
        LocalDate to = month.atEndOfMonth();
        BigDecimal income = transactionRepository.sumAmountByUserAndTypeAndDateRange(
                userId,
                TransactionType.INCOME,
                from,
                to
        );
        BigDecimal expense = transactionRepository.sumAmountByUserAndTypeAndDateRange(
                userId,
                TransactionType.EXPENSE,
                from,
                to
        );
        return new MonthTotals(income, expense);
    }

    private CategorySpendingItem toCategorySpendingItem(CategorySpendingProjection projection) {
        return new CategorySpendingItem(
                projection.getCategoryId(),
                projection.getCategoryName(),
                projection.getAmount()
        );
    }

    private TopSpendingItem toTopSpendingItem(TopSpendingProjection projection) {
        return new TopSpendingItem(projection.getLabel(), projection.getAmount());
    }

    private record MonthTotals(BigDecimal income, BigDecimal expense) {
    }
}
