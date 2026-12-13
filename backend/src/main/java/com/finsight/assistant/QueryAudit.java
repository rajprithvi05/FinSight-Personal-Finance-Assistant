package com.finsight.assistant;

import com.finsight.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "query_audit")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class QueryAudit {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    private User user;

    @Column(nullable = false, length = 2000)
    private String question;

    @Column(name = "generated_sql", columnDefinition = "text")
    private String generatedSql;

    @Column(name = "validation_result", nullable = false, length = 32)
    private String validationResult;

    @Column(name = "latency_ms", nullable = false)
    private long latencyMs;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    private QueryAudit(
            User user,
            String question,
            String generatedSql,
            String validationResult,
            long latencyMs
    ) {
        this.id = UUID.randomUUID();
        this.user = user;
        this.question = question;
        this.generatedSql = generatedSql;
        this.validationResult = validationResult;
        this.latencyMs = latencyMs;
    }

    public static QueryAudit create(
            User user,
            String question,
            String generatedSql,
            String validationResult,
            long latencyMs
    ) {
        return new QueryAudit(user, question, generatedSql, validationResult, latencyMs);
    }

    @PrePersist
    void setCreatedTimestamp() {
        createdAt = Instant.now();
    }
}
