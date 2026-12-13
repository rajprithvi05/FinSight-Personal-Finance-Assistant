package com.finsight.category;

import com.finsight.common.TransactionType;
import com.finsight.user.User;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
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
@Table(name = "categories")
@Getter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Category {

    @Id
    @Column(nullable = false, updatable = false)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, updatable = false)
    private User user;

    @Column(nullable = false, length = 100)
    private String name;

    @Enumerated(EnumType.STRING)
    @Column(name = "category_type", nullable = false, length = 20, updatable = false)
    private TransactionType type;

    @Column(name = "is_default", nullable = false, updatable = false)
    private boolean defaultCategory;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    private Category(User user, String name, TransactionType type, boolean defaultCategory) {
        this.id = UUID.randomUUID();
        this.user = user;
        this.name = name;
        this.type = type;
        this.defaultCategory = defaultCategory;
    }

    public static Category create(User user, String name, TransactionType type, boolean defaultCategory) {
        return new Category(user, name, type, defaultCategory);
    }

    public void rename(String name) {
        this.name = name;
    }

    @PrePersist
    void setCreatedTimestamp() {
        createdAt = Instant.now();
    }
}
