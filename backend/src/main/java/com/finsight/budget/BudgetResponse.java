package com.finsight.budget;

import java.math.BigDecimal;
import java.util.UUID;

public record BudgetResponse(
        UUID budgetId,
        UUID categoryId,
        String categoryName,
        int year,
        int month,
        BigDecimal amount,
        BigDecimal spent,
        BigDecimal percentUsed,
        boolean overBudget
) {
}
