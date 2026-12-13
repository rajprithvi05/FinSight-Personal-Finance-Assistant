package com.finsight.category;

import com.finsight.common.TransactionType;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface CategoryRepository extends JpaRepository<Category, UUID> {

    List<Category> findAllByUser_IdOrderByTypeAscNameAsc(UUID userId);

    List<Category> findAllByUser_IdAndTypeOrderByNameAsc(UUID userId, TransactionType type);

    Optional<Category> findByIdAndUser_Id(UUID id, UUID userId);

    boolean existsByUser_IdAndNameIgnoreCaseAndType(UUID userId, String name, TransactionType type);

    boolean existsByUser_IdAndNameIgnoreCaseAndTypeAndIdNot(
            UUID userId,
            String name,
            TransactionType type,
            UUID id
    );
}
