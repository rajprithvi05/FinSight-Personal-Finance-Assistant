package com.finsight.transaction;

import com.finsight.common.TransactionType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TransactionRepository extends
        JpaRepository<Transaction, UUID>,
        JpaSpecificationExecutor<Transaction> {

    Optional<Transaction> findByIdAndUser_Id(UUID id, UUID userId);

    List<Transaction> findAllByUser_IdOrderByTransactionDateDesc(UUID userId);

    boolean existsByAccount_IdAndUser_Id(UUID accountId, UUID userId);

    boolean existsByCategory_IdAndUser_Id(UUID categoryId, UUID userId);

    @Query("""
            select coalesce(sum(t.amount), 0.00)
            from Transaction t
            where t.user.id = :userId
              and t.type = :type
              and t.transactionDate between :from and :to
            """)
    BigDecimal sumAmountByUserAndTypeAndDateRange(
            @Param("userId") UUID userId,
            @Param("type") TransactionType type,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            select coalesce(sum(t.amount), 0.00)
            from Transaction t
            where t.user.id = :userId
              and t.category.id = :categoryId
              and t.type = com.finsight.common.TransactionType.EXPENSE
              and t.transactionDate between :from and :to
            """)
    BigDecimal sumExpensesByUserAndCategoryAndDateRange(
            @Param("userId") UUID userId,
            @Param("categoryId") UUID categoryId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            select c.id as categoryId, c.name as categoryName, sum(t.amount) as amount
            from Transaction t
            join t.category c
            where t.user.id = :userId
              and t.type = com.finsight.common.TransactionType.EXPENSE
              and t.transactionDate between :from and :to
            group by c.id, c.name
            order by sum(t.amount) desc, c.name asc
            """)
    List<CategorySpendingProjection> findCategorySpending(
            @Param("userId") UUID userId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to
    );

    @Query("""
            select
              case when t.merchant is null or trim(t.merchant) = '' then c.name else t.merchant end as label,
              sum(t.amount) as amount
            from Transaction t
            join t.category c
            where t.user.id = :userId
              and t.type = com.finsight.common.TransactionType.EXPENSE
              and t.transactionDate between :from and :to
            group by case when t.merchant is null or trim(t.merchant) = '' then c.name else t.merchant end
            order by sum(t.amount) desc
            """)
    List<TopSpendingProjection> findTopSpending(
            @Param("userId") UUID userId,
            @Param("from") LocalDate from,
            @Param("to") LocalDate to,
            Pageable pageable
    );
}
