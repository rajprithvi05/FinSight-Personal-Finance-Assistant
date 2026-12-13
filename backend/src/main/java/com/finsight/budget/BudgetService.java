package com.finsight.budget;

import com.finsight.api.InvalidRequestException;
import com.finsight.api.ResourceConflictException;
import com.finsight.api.ResourceNotFoundException;
import com.finsight.category.Category;
import com.finsight.category.CategoryRepository;
import com.finsight.common.TransactionType;
import com.finsight.transaction.TransactionRepository;
import com.finsight.user.UserRepository;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.DateTimeException;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.UUID;

@Service
public class BudgetService {

    private final BudgetRepository budgetRepository;
    private final CategoryRepository categoryRepository;
    private final TransactionRepository transactionRepository;
    private final UserRepository userRepository;

    public BudgetService(
            BudgetRepository budgetRepository,
            CategoryRepository categoryRepository,
            TransactionRepository transactionRepository,
            UserRepository userRepository
    ) {
        this.budgetRepository = budgetRepository;
        this.categoryRepository = categoryRepository;
        this.transactionRepository = transactionRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<BudgetResponse> list(UUID userId, YearMonth period) {
        return budgetRepository.findAllByUser_IdAndYearAndMonthOrderByCategory_NameAsc(
                        userId,
                        period.getYear(),
                        period.getMonthValue()
                )
                .stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public BudgetResponse get(UUID userId, UUID budgetId) {
        return toResponse(findBudget(userId, budgetId));
    }

    @Transactional
    public BudgetResponse create(UUID userId, BudgetRequest request) {
        Category category = findExpenseCategory(userId, request.categoryId());
        if (budgetRepository.existsByUser_IdAndCategory_IdAndYearAndMonth(
                userId,
                category.getId(),
                request.year(),
                request.month()
        )) {
            throw new ResourceConflictException("A budget already exists for this category and month");
        }

        Budget budget = Budget.create(
                userRepository.getReferenceById(userId),
                category,
                request.year(),
                request.month(),
                request.amount()
        );
        try {
            return toResponse(budgetRepository.saveAndFlush(budget));
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("A budget already exists for this category and month");
        }
    }

    @Transactional
    public BudgetResponse update(UUID userId, UUID budgetId, BudgetRequest request) {
        Budget budget = findBudget(userId, budgetId);
        Category category = findExpenseCategory(userId, request.categoryId());
        if (budgetRepository.existsByUser_IdAndCategory_IdAndYearAndMonthAndIdNot(
                userId,
                category.getId(),
                request.year(),
                request.month(),
                budgetId
        )) {
            throw new ResourceConflictException("A budget already exists for this category and month");
        }

        budget.update(category, request.year(), request.month(), request.amount());
        try {
            return toResponse(budgetRepository.saveAndFlush(budget));
        } catch (DataIntegrityViolationException exception) {
            throw new ResourceConflictException("Budget update conflicts with existing data");
        }
    }

    @Transactional
    public void delete(UUID userId, UUID budgetId) {
        budgetRepository.delete(findBudget(userId, budgetId));
    }

    private Budget findBudget(UUID userId, UUID budgetId) {
        return budgetRepository.findByIdAndUser_Id(budgetId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Budget"));
    }

    private Category findExpenseCategory(UUID userId, UUID categoryId) {
        Category category = categoryRepository.findByIdAndUser_Id(categoryId, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Category"));
        if (category.getType() != TransactionType.EXPENSE) {
            throw new InvalidRequestException("Budgets can only be created for expense categories");
        }
        return category;
    }

    private BudgetResponse toResponse(Budget budget) {
        YearMonth period = YearMonth.of(budget.getYear(), budget.getMonth());
        BigDecimal spent = transactionRepository.sumExpensesByUserAndCategoryAndDateRange(
                budget.getUser().getId(),
                budget.getCategory().getId(),
                period.atDay(1),
                period.atEndOfMonth()
        );
        BigDecimal percentUsed = spent
                .multiply(BigDecimal.valueOf(100))
                .divide(budget.getAmount(), 2, RoundingMode.HALF_UP);

        return new BudgetResponse(
                budget.getId(),
                budget.getCategory().getId(),
                budget.getCategory().getName(),
                budget.getYear(),
                budget.getMonth(),
                budget.getAmount(),
                spent,
                percentUsed,
                spent.compareTo(budget.getAmount()) > 0
        );
    }

    public static YearMonth parsePeriod(String month) {
        if (month == null || month.isBlank()) {
            return YearMonth.now();
        }
        try {
            return YearMonth.parse(month);
        } catch (DateTimeParseException exception) {
            throw new InvalidRequestException("Month must use the YYYY-MM format");
        }
    }

    public static YearMonth period(int year, int month) {
        try {
            return YearMonth.of(year, month);
        } catch (DateTimeException exception) {
            throw new InvalidRequestException("Year and month are invalid");
        }
    }
}
