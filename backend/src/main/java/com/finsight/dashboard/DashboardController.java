package com.finsight.dashboard;

import com.finsight.budget.BudgetService;
import com.finsight.budget.BudgetResponse;
import com.finsight.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping("/summary")
    public MonthlySummary summary(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String month
    ) {
        return dashboardService.summary(principal.getId(), BudgetService.parsePeriod(month));
    }

    @GetMapping("/spending-by-category")
    public List<CategorySpendingItem> spendingByCategory(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String month
    ) {
        return dashboardService.spendingByCategory(principal.getId(), BudgetService.parsePeriod(month));
    }

    @GetMapping("/trend")
    public List<TrendItem> trend(@AuthenticationPrincipal UserPrincipal principal) {
        return dashboardService.trend(principal.getId());
    }

    @GetMapping("/top-spending")
    public List<TopSpendingItem> topSpending(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String month
    ) {
        return dashboardService.topSpending(principal.getId(), BudgetService.parsePeriod(month));
    }

    @GetMapping("/budgets")
    public List<BudgetResponse> budgets(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String month
    ) {
        return dashboardService.budgetProgress(principal.getId(), BudgetService.parsePeriod(month));
    }
}
