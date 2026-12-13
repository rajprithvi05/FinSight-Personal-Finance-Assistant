package com.finsight.category;

import com.finsight.common.TransactionType;

import java.time.Instant;
import java.util.UUID;

public record CategoryResponse(
        UUID id,
        String name,
        TransactionType type,
        boolean defaultCategory,
        Instant createdAt
) {
}
