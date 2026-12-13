package com.finsight.transaction;

import java.math.BigDecimal;
import java.util.UUID;

public interface CategorySpendingProjection {

    UUID getCategoryId();

    String getCategoryName();

    BigDecimal getAmount();
}
