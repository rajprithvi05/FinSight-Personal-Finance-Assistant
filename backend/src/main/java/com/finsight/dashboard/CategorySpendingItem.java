package com.finsight.dashboard;

import java.math.BigDecimal;
import java.util.UUID;

public record CategorySpendingItem(UUID categoryId, String categoryName, BigDecimal amount) {
}
