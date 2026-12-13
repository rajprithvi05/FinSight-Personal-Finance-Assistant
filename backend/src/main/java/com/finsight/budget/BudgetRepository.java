package com.finsight.budget;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface BudgetRepository extends JpaRepository<Budget, UUID> {

    List<Budget> findAllByUser_IdAndYearAndMonthOrderByCategory_NameAsc(UUID userId, int year, int month);

    Optional<Budget> findByIdAndUser_Id(UUID id, UUID userId);

    boolean existsByUser_IdAndCategory_IdAndYearAndMonth(
            UUID userId,
            UUID categoryId,
            int year,
            int month
    );

    boolean existsByUser_IdAndCategory_IdAndYearAndMonthAndIdNot(
            UUID userId,
            UUID categoryId,
            int year,
            int month,
            UUID id
    );
}
