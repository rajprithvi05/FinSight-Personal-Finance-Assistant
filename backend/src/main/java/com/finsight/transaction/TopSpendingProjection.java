package com.finsight.transaction;

import java.math.BigDecimal;

public interface TopSpendingProjection {

    String getLabel();

    BigDecimal getAmount();
}
