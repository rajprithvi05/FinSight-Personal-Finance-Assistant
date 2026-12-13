package com.finsight.dashboard;

import java.math.BigDecimal;

public record TrendItem(String month, BigDecimal income, BigDecimal expense) {
}
