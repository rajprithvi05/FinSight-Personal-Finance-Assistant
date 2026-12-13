package com.finsight.account;

import java.time.Instant;
import java.util.UUID;

public record AccountResponse(
        UUID id,
        String name,
        AccountType type,
        String currency,
        Instant createdAt,
        Instant updatedAt
) {
}
