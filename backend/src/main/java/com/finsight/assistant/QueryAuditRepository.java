package com.finsight.assistant;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface QueryAuditRepository extends JpaRepository<QueryAudit, UUID> {
}
