package com.finsight.transaction;

import com.finsight.common.TransactionType;

import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public record TransactionResponse(
        UUID id,
        UUID accountId,
        String accountName,
        UUID categoryId,
        String categoryName,
        TransactionType type,
        BigDecimal amount,
        String description,
        String merchant,
        LocalDate transactionDate,
        Instant createdAt,
        Instant updatedAt
) {
}
